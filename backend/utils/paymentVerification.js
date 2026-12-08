import Order from '../models/Order.js';
import UploadedList from '../models/UploadedList.js';
import PaymentLog from '../models/PaymentLog.js';

/**
 * Validates that a UTR is a 12-digit numeric string and has not been used
 * in either the Order or UploadedList collections.
 */
export const validateAndCheckDuplicateUtr = async (rawUtr) => {
  const utrNumber = String(rawUtr || '').trim();
  if (!/^\d{12}$/.test(utrNumber)) {
    const err = new Error(
      'Please enter a valid 12-digit numeric UTR / UPI Transaction Reference Number.'
    );
    err.statusCode = 400;
    throw err;
  }

  const [existingOrder, existingList] = await Promise.all([
    Order.findOne({ utrNumber }).select('_id orderId').lean(),
    UploadedList.findOne({ utrNumber }).select('_id').lean(),
  ]);

  if (existingOrder || existingList) {
    const err = new Error(
      'This 12-digit UTR / Transaction ID has already been used. Please enter a valid new payment UTR.'
    );
    err.statusCode = 400;
    throw err;
  }

  return utrNumber;
};

/**
 * Generates a 4-digit numeric handover OTP that is unused across all active
 * unverified Order and UploadedList records.
 */
export const generateUniqueHandoverOtp = async (previousOtp = '') => {
  const [activeOrders, activeLists] = await Promise.all([
    Order.find({ otpVerified: false, handoverOtp: { $nin: ['', null] } })
      .select('handoverOtp')
      .lean(),
    UploadedList.find({ otpVerified: false, handoverOtp: { $nin: ['', null] } })
      .select('handoverOtp')
      .lean(),
  ]);

  const excluded = new Set(
    [...activeOrders, ...activeLists]
      .map((rec) => String(rec.handoverOtp || '').trim())
      .filter(Boolean)
  );
  if (previousOtp) {
    excluded.add(String(previousOtp).trim());
  }

  for (let attempt = 0; attempt < 300; attempt += 1) {
    const candidate = Math.floor(1000 + Math.random() * 9000).toString();
    if (!excluded.has(candidate)) {
      return candidate;
    }
  }

  throw new Error('Unable to allocate a unique 4-digit Security OTP');
};

/**
 * Generates a unique short payment reference code like MC4829.
 */
export const generateUniquePaymentRefCode = async () => {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const candidate = `MC${Math.floor(1000 + Math.random() * 9000)}`;
    const existing = await PaymentLog.findOne({ paymentRefCode: candidate }).select('_id').lean();
    if (!existing) {
      return candidate;
    }
  }
  return `MC${Date.now().toString().slice(-6)}`;
};

/**
 * Marks a PaymentLog and its linked Order / UploadedList as Paid,
 * generates a unique 4-digit Handover Security OTP, and saves both records.
 */
export const completePaymentByRef = async ({
  log,
  verificationSource = 'Admin-Confirmed',
  rawAlertSnippet = '',
}) => {
  if (!log) {
    throw new Error('PaymentLog record is required');
  }

  let linkedRecord = null;
  if (log.referenceType === 'Order') {
    linkedRecord = await Order.findById(log.referenceId);
  } else if (log.referenceType === 'GroceryList') {
    linkedRecord = await UploadedList.findById(log.referenceId);
  }

  if (log.status === 'Paid' && linkedRecord?.handoverOtp) {
    return {
      log,
      record: linkedRecord,
      handoverOtp: linkedRecord.handoverOtp,
    };
  }

  const now = new Date();
  const handoverOtp =
    linkedRecord?.handoverOtp && /^\d{4}$/.test(linkedRecord.handoverOtp)
      ? linkedRecord.handoverOtp
      : await generateUniqueHandoverOtp();

  log.status = 'Paid';
  log.paidAt = log.paidAt || now;
  log.verificationSource = verificationSource;
  if (rawAlertSnippet) {
    log.rawAlertSnippet = String(rawAlertSnippet).slice(0, 300);
  }
  await log.save();

  if (linkedRecord) {
    linkedRecord.paymentStatus = 'Paid';
    linkedRecord.paidAt = linkedRecord.paidAt || now;
    linkedRecord.paymentVerifiedAt = now;
    linkedRecord.verificationSource = verificationSource;
    linkedRecord.paymentRefCode = linkedRecord.paymentRefCode || log.paymentRefCode;
    linkedRecord.handoverOtp = handoverOtp;
    linkedRecord.otpSentAt = linkedRecord.otpSentAt || now;
    if (log.referenceType === 'GroceryList') {
      linkedRecord.paidAmount = linkedRecord.paidAmount || log.amount;
      linkedRecord.paymentMethod = linkedRecord.paymentMethod || 'UPI';
      if (linkedRecord.status === 'New') {
        linkedRecord.status = 'Bill Sent';
      }
    }
    await linkedRecord.save();
  }

  return {
    log,
    record: linkedRecord,
    handoverOtp,
  };
};

