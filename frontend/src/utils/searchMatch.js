/**
 * Matches a normalized product against a search query across English name,
 * Tamil name, brand, category, description, and searchTags/searchKeywords.
 * Supports multi-word and partial Tanglish/English tag matching.
 */
export function matchesProductSearch(product, rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return true;

  const tagsList = Array.isArray(product?.searchTags)
    ? product.searchTags
    : String(product?.searchKeywords || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const haystack = [
    product?.nameEn,
    product?.englishName,
    product?.nameTa,
    product?.tamilName,
    product?.brand,
    product?.category,
    product?.description,
    ...tagsList,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (haystack.includes(q)) return true;

  const words = q.split(/\s+/).filter(Boolean);
  return words.length > 1 && words.every((word) => haystack.includes(word));
}

