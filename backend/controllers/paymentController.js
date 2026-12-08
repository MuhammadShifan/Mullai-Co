import PaymentLog from '../models/PaymentLog.js';
import Order from '../models/Order.js';
import UploadedList from '../models/UploadedList.js';
import { getOrCreateStoreSettings } from '../models/StoreSettings.js';
import {
  completePaymentByRef,
  generateUniquePaymentRefCode,
} from '../utils/paymentVerification.js';

const parseCreditedAmount = (rawAmount, rawText) => {
  if (rawAmount !== undefined && rawAmount !== null && rawAmount !== '') {
    const direct = Number(String(rawAmount).replace(/[^\d.]/g, ''));
    if (Number.isFinite(direct) && direct > 0) return Math.round(direct * 100) / 100;
  }

  const text = String(rawText || '');
  const patterns = [
    /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:credited\s*(?:by|with|for)?|received)\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      const parsed = Number(match[1].replace(/,/g, ''));
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.round(parsed * 100) / 100;
      }
    }
  }
  return 0;
};

export const getPublicUpiSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateStoreSettings();
    return res.status(200).json({
      upiId: settings.upiId,
      merchantName: settings.merchantName,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminUpiSettings = async (req, res, next) => {
  try {
    const upiId = String(req.body?.upiId || '').trim();
    const merchantName = String(req.body?.merchantName || '').trim();

    if (!upiId || !upiId.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid UPI ID (e.g. name@okaxis).' });
    }

    const settings = await getOrCreateStoreSettings();
    settings.upiId = upiId;
    if (merchantName) {
      settings.merchantName = merchantName;
    }
    await settings.save();

    return res.status(200).json({
      success: true,
      upiId: settings.upiId,
      merchantName: settings.merchantName,
    });
  } catch (error) {
    return next(error);
  }
};

export const initiatePaymentSession = async (req, res, next) => {
  try {
    const {
      referenceType,
      referenceId,
      amount,
      customerName,
      customerPhone,
      referenceDisplayId,
      selectedApp,
    } = req.body;

    if (!['Order', 'GroceryList', 'PreBooking'].includes(referenceType) || !referenceId) {
      return res.status(400).json({ message: 'Valid referenceType and referenceId are required' });
    }

    const numericAmount = Math.round(Number(amount || 0) * 100) / 100;
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Valid amount greater than ₹0 is required' });
    }

    const validApp = ['GPay', 'PhonePe', 'Paytm', 'QR'].includes(selectedApp) ? selectedApp : '';

    const existing = await PaymentLog.findOne({
      referenceType,
      referenceId,
      status: 'Awaiting Payment',
      amount: numericAmount,
    }).sort({ createdAt: -1 });

    const settings = await getOrCreateStoreSettings();

    if (existing) {
      if (validApp && existing.selectedApp !== validApp) {
        existing.selectedApp = validApp;
        await existing.save();
      }
      return res.status(200).json({
        paymentRefCode: existing.paymentRefCode,
        amount: existing.amount,
        status: existing.status,
        selectedApp: existing.selectedApp,
        upiId: settings.upiId,
        merchantName: settings.merchantName,
      });
    }

    const paymentRefCode = await generateUniquePaymentRefCode();
    const log = await PaymentLog.create({
      paymentRefCode,
      referenceType,
      referenceId,
      referenceDisplayId: String(referenceDisplayId || '').trim(),
      customerName: String(customerName || '').trim(),
      customerPhone: String(customerPhone || '').trim(),
      amount: numericAmount,
      selectedApp: validApp,
      status: 'Awaiting Payment',
    });

    return res.status(201).json({
      paymentRefCode: log.paymentRefCode,
      amount: log.amount,
      status: log.status,
      selectedApp: log.selectedApp,
      upiId: settings.upiId,
      merchantName: settings.merchantName,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateSelectedPaymentApp = async (req, res, next) => {
  try {
    const code = String(req.params.paymentRefCode || '').trim().toUpperCase();
    const selectedApp = String(req.body?.selectedApp || '').trim();
    if (!['GPay', 'PhonePe', 'Paytm', 'QR'].includes(selectedApp)) {
      return res.status(400).json({ message: 'Invalid UPI app selection' });
    }

    const log = await PaymentLog.findOneAndUpdate(
      { paymentRefCode: code, status: 'Awaiting Payment' },
      { $set: { selectedApp } },
      { new: true }
    );

    if (!log) {
      return res.status(404).json({ message: 'Pending payment log not found' });
    }

    return res.status(200).json({
      success: true,
      paymentRefCode: log.paymentRefCode,
      selectedApp: log.selectedApp,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPaymentStatus = async (req, res, next) => {
  try {
    const code = String(req.params.paymentRefCode || '').trim().toUpperCase();
    const log = await PaymentLog.findOne({ paymentRefCode: code }).lean();
    if (!log) {
      return res.status(404).json({ message: 'Payment reference not found' });
    }

    let handoverOtp = '';
    if (log.status === 'Paid') {
      if (log.referenceType === 'Order') {
        const order = await Order.findById(log.referenceId).select('handoverOtp').lean();
        handoverOtp = order?.handoverOtp || '';
      } else if (log.referenceType === 'GroceryList') {
        const list = await UploadedList.findById(log.referenceId).select('handoverOtp').lean();
        handoverOtp = list?.handoverOtp || '';
      }
    }

    return res.status(200).json({
      paymentRefCode: log.paymentRefCode,
      status: log.status,
      amount: log.amount,
      paidAt: log.paidAt,
      verificationSource: log.verificationSource,
      referenceType: log.referenceType,
      referenceId: log.referenceId,
      referenceDisplayId: log.referenceDisplayId,
      handoverOtp,
    });
  } catch (error) {
    return next(error);
  }
};

export const handleBankAlertWebhook = async (req, res, next) => {
  try {
    const settings = await getOrCreateStoreSettings();
    const providedSecret = String(req.headers['x-webhook-secret'] || '').trim();
    if (!providedSecret || providedSecret !== settings.webhookSecret) {
      return res.status(401).json({ success: false, message: 'Invalid webhook secret' });
    }

    const rawText = String(req.body?.text || '');
    const creditedAmount = parseCreditedAmount(req.body?.amount, rawText);

    // Step 1: Match explicit MCxxxx paymentRefCode in alert text
    const refMatch = rawText.match(/\b(MC\d{4,6})\b/i);
    let targetLog = null;

    if (refMatch?.[1]) {
      const code = refMatch[1].toUpperCase();
      targetLog = await PaymentLog.findOne({
        paymentRefCode: code,
        status: 'Awaiting Payment',
      });
    }

    // Step 2: Otherwise match single Awaiting Payment log in last 10 minutes with exact amount
    if (!targetLog && creditedAmount > 0) {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      const candidates = await PaymentLog.find({
        status: 'Awaiting Payment',
        amount: creditedAmount,
        createdAt: { $gte: tenMinutesAgo },
      })
        .sort({ createdAt: -1 })
        .limit(2);

      if (candidates.length === 1) {
        targetLog = candidates[0];
      }
    }

    if (!targetLog) {
      return res.status(404).json({
        success: false,
        message: 'No unique matching pending payment found for this bank alert.',
      });
    }

    await completePaymentByRef({
      log: targetLog,
      verificationSource: 'Auto-Webhook',
      rawAlertSnippet: rawText,
    });

    return res.status(200).json({
      success: true,
      matchedRef: targetLog.paymentRefCode,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminPaymentLogs = async (req, res, next) => {
  try {
    const logs = await PaymentLog.find().sort({ createdAt: -1 }).lean();

    const orderIds = logs.filter((l) => l.referenceType === 'Order').map((l) => l.referenceId);
    const listIds = logs
      .filter((l) => l.referenceType === 'GroceryList')
      .map((l) => l.referenceId);

    const [orders, lists] = await Promise.all([
      orderIds.length
        ? Order.find({ _id: { $in: orderIds } })
            .select('_id orderId handoverOtp otpVerified deliveryType')
            .lean()
        : [],
      listIds.length
        ? UploadedList.find({ _id: { $in: listIds } })
            .select('_id handoverOtp otpVerified deliveryMode')
            .lean()
        : [],
    ]);

    const orderMap = new Map(orders.map((o) => [String(o._id), o]));
    const listMap = new Map(lists.map((l) => [String(l._id), l]));

    const enriched = logs.map((log) => {
      const linked =
        log.referenceType === 'Order'
          ? orderMap.get(String(log.referenceId))
          : listMap.get(String(log.referenceId));
      return {
        ...log,
        handoverOtp: linked?.handoverOtp || '',
        otpVerified: Boolean(linked?.otpVerified),
        deliveryMode: linked?.deliveryType || linked?.deliveryMode || '',
      };
    });

    return res.status(200).json(enriched);
  } catch (error) {
    return next(error);
  }
};

export const confirmAdminPayment = async (req, res, next) => {
  try {
    const code = String(req.params.paymentRefCode || '').trim().toUpperCase();
    const log = await PaymentLog.findOne({ paymentRefCode: code });
    if (!log) {
      return res.status(404).json({ success: false, message: 'Payment log not found' });
    }

    const result = await completePaymentByRef({
      log,
      verificationSource: 'Admin-Confirmed',
    });

    return res.status(200).json({
      success: true,
      log: result.log,
      handoverOtp: result.handoverOtp,
    });
  } catch (error) {
    return next(error);
  }
};

