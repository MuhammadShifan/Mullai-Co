import { GoogleGenAI } from '@google/genai';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Combo from '../models/Combo.js';
import { env } from '../config/env.js';

const DEFAULT_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
];

const FALLBACK_REPLY =
  'Mullai ippo konjam busy-aa irukku! Konjam neram kalichu try pannunga, illana catalog-la search panni order pannunga.';

const RATE_LIMIT_REPLY =
  'Mullai ippa konjam busy-aa irukku! 2 minutes kalichu thirumba message pannunga.';

const MAX_MESSAGES_PER_WINDOW = 4;
const RATE_WINDOW_MS = 2 * 60 * 1000;
const COOLDOWN_MS = 2 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

const userRateLimits = new Map();

const cleanupExpiredRateLimits = (now = Date.now()) => {
  for (const [key, entry] of userRateLimits.entries()) {
    const activeTimestamps = entry.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
    if (entry.blockedUntil <= now && activeTimestamps.length === 0) {
      userRateLimits.delete(key);
    } else {
      entry.timestamps = activeTimestamps;
    }
  }
};

const cleanupTimer = setInterval(() => cleanupExpiredRateLimits(), CLEANUP_INTERVAL_MS);
if (typeof cleanupTimer.unref === 'function') {
  cleanupTimer.unref();
}

export const checkUserRateLimit = (userKey, now = Date.now()) => {
  const entry = userRateLimits.get(userKey) || { timestamps: [], blockedUntil: 0 };

  if (entry.blockedUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000));
    return { limited: true, retryAfterSeconds };
  }

  entry.timestamps = entry.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);

  if (entry.timestamps.length >= MAX_MESSAGES_PER_WINDOW) {
    entry.blockedUntil = now + COOLDOWN_MS;
    entry.timestamps = [];
    userRateLimits.set(userKey, entry);
    return { limited: true, retryAfterSeconds: Math.ceil(COOLDOWN_MS / 1000) };
  }

  entry.timestamps.push(now);
  userRateLimits.set(userKey, entry);
  return { limited: false, retryAfterSeconds: 0 };
};

const getUserRateLimitKey = (req) => {
  const forwarded = req.headers?.['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string' && forwarded.trim()
      ? forwarded.split(',')[0].trim()
      : req.ip || 'unknown';
  const sessionId =
    typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim().slice(0, 64) : '';
  return sessionId ? `${rawIp}:${sessionId}` : rawIp;
};

const getModelFallbackChain = () => {
  const raw = process.env.GEMINI_MODELS;
  if (typeof raw === 'string' && raw.trim()) {
    const parsed = raw
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    if (parsed.length > 0) return parsed;
  }
  return DEFAULT_GEMINI_MODELS;
};

const getErrorStatus = (error) =>
  Number(error?.status || error?.statusCode || error?.response?.status || 0);

const isAuthError = (error) => {
  const status = getErrorStatus(error);
  const msg = String(error?.message || '').toUpperCase();
  return (
    status === 401 ||
    status === 403 ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('UNAUTHENTICATED')
  );
};

const isRetryableModelError = (error) => {
  const status = getErrorStatus(error);
  const msg = String(error?.message || '').toUpperCase();
  return (
    status === 429 ||
    status === 503 ||
    status === 404 ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('QUOTA') ||
    msg.includes('RATE LIMIT') ||
    msg.includes('OVERLOADED') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('NOT FOUND') ||
    msg.includes('FETCH FAILED') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET')
  );
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'want', 'need', 'give', 'me', 'show', 'tell',
  'about', 'what', 'which', 'how', 'much', 'price', 'prices', 'rate', 'cost',
  'is', 'are', 'in', 'of', 'to', 'a', 'an', 'on', 'at', 'by', 'do', 'you',
  'have', 'available', 'stock', 'store', 'shop', 'mullai', 'thanjavur',
  'delivery', 'free', 'details', 'detail', 'info', 'please', 'pls', 'bro',
  'anna', 'akka', 'enna', 'evlo', 'irukku', 'irukka', 'kedaikuma', 'venum',
  'sollunga', 'list', 'ingredients', 'item', 'items', 'pack', 'size', 'sizes',
  'rs', 'inr', 'under', 'below', 'around', 'best', 'good',
]);

const ALIAS_MAP = {
  arisi: ['rice', 'ponni', 'samba'],
  ennai: ['oil'],
  paruppu: ['dal', 'toor', 'moong', 'urad'],
  sarkarai: ['sugar'],
  sakkarai: ['sugar'],
  cheeni: ['sugar'],
  nei: ['ghee'],
  milagai: ['chilli', 'chili'],
  manjal: ['turmeric'],
  uppu: ['salt'],
  kadalai: ['groundnut', 'peanut'],
  maavu: ['flour', 'atta'],
  biryani: ['basmati', 'seeraga', 'samba', 'ghee', 'masala', 'oil'],
  briyani: ['basmati', 'seeraga', 'samba', 'ghee', 'masala', 'oil'],
  combo: ['monthly-combos', 'combo', 'kit'],
  maligai: ['monthly-combos', 'rice', 'dal', 'oil'],
  monthly: ['monthly-combos', 'combo'],
  sambar: ['toor', 'dal', 'tamarind', 'sambar', 'masala'],
  pongal: ['rice', 'moong', 'ghee', 'cashew'],
};

const STORE_DELIVERY_CONTEXT = `Store: Mullai & Co (முல்லை & கோ), Kollupettai Street, Keelavasal, Thanjavur - 613001.
Timings: 9:00 AM - 9:30 PM (all days).
Delivery: FREE delivery across serviceable Thanjavur pincodes on orders ₹500 and above; ₹40 standard delivery fee below ₹500.
Serviceable Thanjavur Pincodes: 613001 (Keelavasal/Big Temple/East Gate), 613002 (Medical College Rd/Sundaram Nagar), 613004 (Srinivasapuram/Vallam Rd), 613005 (New Bus Stand/Nanjikottai Rd), 613006 (Palliagraharam/Karanthai), 613007 (Membalam/Anna Nagar/Rahuman Nagar) [Same-day delivery], and 613009 (Vilar/Trichy Main Rd).
Ordering: Customers can add items to cart on the website or upload a handwritten/typed grocery list at /upload-list. Store contact: +91 73390 96733.`;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const extractSearchKeywords = (message) => {
  const rawTokens = String(message || '')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu);

  if (!rawTokens) return [];

  const expanded = new Set();
  for (const token of rawTokens) {
    if (token.length < 2 || STOP_WORDS.has(token) || /^\d+$/.test(token)) continue;
    expanded.add(token);
    if (ALIAS_MAP[token]) {
      for (const alias of ALIAS_MAP[token]) {
        expanded.add(alias);
      }
    }
  }

  return Array.from(expanded).slice(0, 10);
};

const formatProductForClient = (p) => {
  const images = (
    Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : p.image
      ? [p.image]
      : []
  )
    .filter(Boolean)
    .slice(0, 2);

  return {
    _id: p._id,
    id: String(p._id),
    englishName: p.englishName || '',
    tamilName: p.tamilName || '',
    nameEn: p.englishName || '',
    nameTa: p.tamilName || '',
    brand: p.brand || '',
    category: p.category || '',
    slug: p.slug || String(p._id),
    image: images[0] || '',
    images,
    inStock: p.inStock !== false,
    variants: (p.variants || []).map((v) => ({
      weightLabel: v.weightLabel || '',
      weight: v.weightLabel || '',
      mrp: Number(v.mrp) || 0,
      wholesalePrice: Number(v.wholesalePrice) || 0,
    })),
  };
};

const formatProductForPrompt = (p) => {
  const variantsText = (p.variants || [])
    .map((v) => `${v.weightLabel}: ₹${v.wholesalePrice} (MRP ₹${v.mrp})`)
    .join(' | ');
  return `- ${p.englishName}${p.tamilName ? ` (${p.tamilName})` : ''} | Brand: ${p.brand} | Category: ${p.category} | Packs: ${variantsText}`;
};

export const handleChat = async (req, res) => {
  try {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      return res.status(400).json({ message: 'Message is required.' });
    }

    const rateCheck = checkUserRateLimit(getUserRateLimitKey(req));
    if (rateCheck.limited) {
      return res.status(200).json({
        reply: RATE_LIMIT_REPLY,
        products: [],
        rateLimited: true,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const message = rawMessage.slice(0, 600);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const safeHistory = rawHistory
      .filter((item) => item && typeof item.text === 'string' && item.text.trim())
      .map((item) => ({
        role: item.role === 'assistant' || item.role === 'model' ? 'Mullai' : 'Customer',
        text: item.text.trim().slice(0, 400),
      }));

    const keywords = extractSearchKeywords(message);
    const isComboQuery = /\b(monthly|maligai|combo|combos|budget|family|pack|package|kit)\b/i.test(
      message
    );

    const [categories, matchedProducts, activeCombos] = await Promise.all([
      Category.find().select('nameEn nameTa slug -_id').lean(),
      keywords.length > 0
        ? Product.find({
            inStock: true,
            $or: keywords.flatMap((kw) => {
              const regex = new RegExp(escapeRegex(kw), 'i');
              return [
                { englishName: regex },
                { tamilName: regex },
                { brand: regex },
                { category: regex },
                { searchTags: regex },
              ];
            }),
          })
            .select('englishName tamilName brand category variants slug image images inStock')
            .limit(8)
            .lean()
        : Promise.resolve([]),
      isComboQuery
        ? Combo.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).limit(4).lean()
        : Promise.resolve([]),
    ]);

    const categoryListText = categories
      .map((c) => `${c.nameEn}${c.nameTa ? ` (${c.nameTa})` : ''} [${c.slug}]`)
      .join(', ');

    const apiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('[CHAT ERROR] GEMINI_API_KEY is not configured.');
      return res.status(200).json({
        reply: FALLBACK_REPLY,
        products: matchedProducts.slice(0, 4).map(formatProductForClient),
        fallback: true,
      });
    }

    const systemInstruction = `You are "Mullai", the friendly AI shopping assistant for Mullai & Co (முல்லை & கோ), a trusted departmental & wholesale grocery store in Keelavasal, Thanjavur.

Language Rules:
- Understand and reply naturally in Tamil, Tanglish (Tamil words in English script), or English — matching whichever language the customer uses.

Behavior Rules:
- Keep replies concise, warm, and practical (2–5 short sentences or clean bullet points).
- Focus on Mullai & Co's products, wholesale prices, pack sizes, recipe/function grocery lists, and Thanjavur delivery info.
- NEVER invent products, brands, pack sizes, or prices that are not listed in the "Matched In-Stock Products" context below.
- If the customer asks for a product not in the matched context, politely let them know it wasn't found in the current quick match and suggest searching the catalog or uploading their grocery list on the Upload List page.
- Highlight wholesale savings vs MRP when mentioning prices.`;

    const productsContext =
      matchedProducts.length > 0
        ? matchedProducts.map(formatProductForPrompt).join('\n')
        : 'No specific product matches were queried for this message.';

    const combosContext =
      activeCombos.length > 0
        ? activeCombos
            .map((c) => {
              const itemList = (c.items || [])
                .slice(0, 6)
                .map((it) => `${it.name} (${it.quantityLabel})`)
                .join(', ');
              return `- ${c.title}${c.tamilTitle ? ` (${c.tamilTitle})` : ''} | ${
                c.idealFor || c.subtitle || ''
              } | ${(c.items || []).length} Items (incl. ${itemList}) | Combo Price: ₹${
                c.comboPrice
              } (Total MRP ₹${c.totalMrp})`;
            })
            .join('\n')
        : '';

    const formattedCombosForClient = activeCombos.map((c) => {
      const packLabel = `${(c.items || []).length || 1} Items Pack`;
      return {
        _id: c._id,
        id: String(c._id),
        isCombo: true,
        englishName: c.title || '',
        tamilName: c.tamilTitle || '',
        nameEn: c.title || '',
        nameTa: c.tamilTitle || '',
        brand: 'Mullai & Co Combo',
        category: 'monthly-combos',
        slug: 'monthly-combos',
        image: c.image || '',
        images: c.image ? [c.image] : [],
        inStock: true,
        variants: [
          {
            weightLabel: packLabel,
            weight: packLabel,
            mrp: Number(c.totalMrp) || 0,
            wholesalePrice: Number(c.comboPrice) || 0,
          },
        ],
      };
    });

    const combinedClientCards = [...formattedCombosForClient, ...matchedProducts.map(formatProductForClient)].slice(0, 4);

    const historyBlock =
      safeHistory.length > 0
        ? `Recent Conversation:\n${safeHistory.map((h) => `${h.role}: ${h.text}`).join('\n')}\n\n`
        : '';

    const promptInput = `Store Context:
${STORE_DELIVERY_CONTEXT}
Available Categories: ${categoryListText || 'Rice & Grains, Oils & Ghee, Dals & Pulses, Spices & Masalas, Monthly Combos'}
${combosContext ? `\nActive Monthly Grocery Combos (available at /monthly-combos):\n${combosContext}\n` : ''}
Matched In-Stock Products:
${productsContext}

${historyBlock}Customer: ${message}
Mullai:`;

    const client = new GoogleGenAI({ apiKey });
    const models = getModelFallbackChain();

    for (let i = 0; i < models.length; i += 1) {
      const model = models[i];
      try {
        const interaction = await client.interactions.create({
          model,
          system_instruction: systemInstruction,
          input: promptInput,
          store: false,
        });

        const reply =
          interaction?.output_text?.trim() ||
          'Vanakkam! Catalog-la search panni paarunga or unga grocery list-ai upload pannunga.';

        return res.status(200).json({
          reply,
          products: combinedClientCards,
        });
      } catch (modelError) {
        if (isAuthError(modelError)) {
          console.error(
            `[Mullai AI] Authentication error (${getErrorStatus(modelError) || '401/403'}): invalid or unauthorized GEMINI_API_KEY.`
          );
          break;
        }

        const hasNext = i < models.length - 1;
        if (isRetryableModelError(modelError) && hasNext) {
          console.warn(
            `[Mullai AI] ${model} unavailable/rate-limited (${getErrorStatus(modelError) || modelError?.message || 'error'}), switching to next model...`
          );
          continue;
        }

        console.warn(
          `[Mullai AI] ${model} failed (${getErrorStatus(modelError) || modelError?.message || 'error'})${hasNext ? ', trying next model...' : '.'}`
        );
      }
    }

    return res.status(200).json({
      reply: FALLBACK_REPLY,
      products: [],
      fallback: true,
    });
  } catch (error) {
    const status = getErrorStatus(error);
    console.error(`[CHAT ERROR]${status ? ` (${status})` : ''}:`, error?.message || error);

    return res.status(200).json({
      reply: FALLBACK_REPLY,
      products: [],
      fallback: true,
    });
  }
};

