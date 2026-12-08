import UploadedList from '../models/UploadedList.js';
import PaymentLog from '../models/PaymentLog.js';
import {
  generateUniqueHandoverOtp,
  generateUniquePaymentRefCode,
  validateAndCheckDuplicateUtr,
} from '../utils/paymentVerification.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const generateUniqueListOtp = generateUniqueHandoverOtp;

const sendListOtpToWhatsApp = async ({ phone, customerName, listId, otp, deliveryMode }) => {
  const shortId = String(listId || '').slice(-6).toUpperCase();
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (token && phoneId) {
    try {
      const digits = String(phone || '').replace(/\D/g, '');
      const to = digits.length === 10 ? `91${digits}` : digits;
      const bodyText = `Vanakkam ${customerName}! Your Mullai & Co Grocery List #${shortId} (${deliveryMode}) Security OTP is: ${otp}. Share your Name & this OTP at handover.`;

      const resp = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body: bodyText },
        }),
      });
      if (!resp.ok) {
        console.warn(`[Mullai List WhatsApp OTP] Cloud API returned ${resp.status}`);
      }
    } catch (err) {
      console.warn('[Mullai List WhatsApp OTP] Cloud API request failed:', err?.message || err);
    }
  } else {
    console.log(
      `[Mullai List WhatsApp OTP] To: ${phone} | Customer: ${customerName} | List: #${shortId} | Security OTP: ${otp}`
    );
  }
};

export const createUploadedList = async (req, res, next) => {
  try {
    const { customerName, mobile, address, extraItems, deliveryMode } = req.body;
    if (!customerName || !mobile) {
      return res.status(400).json({ message: 'Customer name and mobile number are required' });
    }

    const normalizedDeliveryMode =
      deliveryMode === 'Store Pickup' ? 'Store Pickup' : 'Home Delivery';
    const resolvedAddress =
      normalizedDeliveryMode === 'Store Pickup'
        ? String(address || 'Store Pickup - Kollupettai Street, Keelavasal').trim()
        : String(address || '').trim();

    let listImageUrl = req.body.listImage || '';
    if (req.file) {
      listImageUrl = `/uploads/${req.file.filename}`;
    }

    const created = await UploadedList.create({
      customerName: String(customerName).trim(),
      mobile: String(mobile).trim(),
      deliveryMode: normalizedDeliveryMode,
      paymentMode: 'Online Payment Only',
      address: resolvedAddress,
      listImage: listImageUrl,
      extraItems: String(extraItems || '').trim(),
    });

    return res.status(201).json(created);
  } catch (error) {
    return next(error);
  }
};

export const getUploadedLists = async (req, res, next) => {
  try {
    const lists = await UploadedList.find().sort({ createdAt: -1 });
    return res.status(200).json(lists);
  } catch (error) {
    return next(error);
  }
};

export const getUploadedListHistory = async (req, res, next) => {
  try {
    const mobile = String(req.user?.mobile || '').replace(/\D/g, '');
    if (!mobile) {
      return res.status(401).json({ message: 'Authenticated mobile number not found' });
    }

    const history = await UploadedList.find({ mobile })
      .select('-handoverOtp')
      .sort({ createdAt: -1 });

    return res.status(200).json(history);
  } catch (error) {
    return next(error);
  }
};

export const updateUploadedList = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ message: 'Uploaded list not found' });
    }

    if (req.body.status !== undefined) {
      list.status = req.body.status;
    }
    if (req.body.estimatedBillAmount !== undefined) {
      list.estimatedBillAmount = Number(req.body.estimatedBillAmount);
    }

    const updated = await list.save();
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const deleteUploadedList = async (req, res, next) => {
  try {
    const deleted = await UploadedList.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Uploaded list not found' });
    }
    return res.status(200).json({ message: 'Uploaded list deleted' });
  } catch (error) {
    return next(error);
  }
};

export const sendListOtp = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    const newOtp = await generateUniqueListOtp(list.handoverOtp || '');
    const estAmount = Number(req.body?.estimatedAmount);
    if (Number.isFinite(estAmount) && estAmount > 0) {
      list.estimatedBillAmount = estAmount;
    }

    list.handoverOtp = newOtp;
    list.otpSentAt = new Date();
    list.otpVerified = false;
    if (list.status === 'New') {
      list.status = 'Bill Sent';
    }

    const updated = await list.save();
    await sendListOtpToWhatsApp({
      phone: updated.mobile,
      customerName: updated.customerName,
      listId: updated._id,
      otp: newOtp,
      deliveryMode: updated.deliveryMode || 'Home Delivery',
    });

    return res.status(200).json({
      success: true,
      otp: newOtp,
      list: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUploadedListById = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id).select('-handoverOtp');
    if (!list) {
      return res.status(404).json({ message: 'Grocery list not found' });
    }
    return res.status(200).json(list);
  } catch (error) {
    return next(error);
  }
};

export const initiateListPayment = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    const amount = Math.round(Number(req.body?.amount || list.estimatedBillAmount || 0) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid payment amount greater than ₹0.',
      });
    }

    // Reuse active Awaiting Payment session if same amount
    if (list.paymentRefCode && list.paymentStatus === 'Awaiting Payment' && list.paidAmount === amount) {
      const existingLog = await PaymentLog.findOne({
        paymentRefCode: list.paymentRefCode,
        status: 'Awaiting Payment',
      }).lean();
      if (existingLog) {
        const safeList = list.toObject();
        delete safeList.handoverOtp;
        return res.status(200).json({
          success: true,
          paymentRefCode: existingLog.paymentRefCode,
          list: safeList,
        });
      }
    }

    const paymentRefCode = await generateUniquePaymentRefCode();
    const shortId = `#${String(list._id).slice(-6).toUpperCase()}`;

    list.paymentStatus = 'Awaiting Payment';
    list.paymentMethod = 'UPI';
    list.paidAmount = amount;
    list.paymentRefCode = paymentRefCode;
    list.paymentRejectionReason = '';
    const updated = await list.save();

    await PaymentLog.create({
      paymentRefCode,
      referenceType: 'GroceryList',
      referenceId: list._id,
      referenceDisplayId: shortId,
      customerName: list.customerName,
      customerPhone: list.mobile,
      amount,
      status: 'Awaiting Payment',
    });

    const safeList = updated.toObject();
    delete safeList.handoverOtp;

    return res.status(200).json({
      success: true,
      paymentRefCode,
      list: safeList,
    });
  } catch (error) {
    return next(error);
  }
};

export const payUploadedList = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    const paymentMethod = String(req.body?.paymentMethod || 'UPI').trim();
    const amount = Number(req.body?.amount);
    const rawUtr = req.body?.utrNumber || req.body?.transactionRef || '';

    if (!['UPI', 'Card'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Only Online Payment (UPI / Card) is accepted — Cash on Delivery is not available.',
      });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid payment amount greater than ₹0.',
      });
    }

    const utrNumber = await validateAndCheckDuplicateUtr(rawUtr);

    list.paymentStatus = 'Verification Pending';
    list.paymentMethod = paymentMethod;
    list.paidAmount = Math.round(amount * 100) / 100;
    list.paidAt = new Date();
    list.paymentRejectionReason = '';
    list.utrNumber = utrNumber;
    list.transactionRef = utrNumber;
    if (req.file) {
      list.paymentScreenshot = `/uploads/${req.file.filename}`;
    }
    list.handoverOtp = '';
    list.otpSentAt = null;
    list.otpVerified = false;

    const updated = await list.save();
    const safeList = updated.toObject();
    delete safeList.handoverOtp;

    return res.status(200).json({
      success: true,
      list: safeList,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return next(error);
  }
};

export const approveListPayment = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    const newOtp = await generateUniqueHandoverOtp(list.handoverOtp || '');
    list.paymentStatus = 'Paid';
    list.paymentVerifiedAt = new Date();
    list.paymentRejectionReason = '';
    list.handoverOtp = newOtp;
    list.otpSentAt = new Date();
    list.otpVerified = false;
    if (list.status === 'New') {
      list.status = 'Bill Sent';
    }

    const updated = await list.save();
    await sendListOtpToWhatsApp({
      phone: updated.mobile,
      customerName: updated.customerName,
      listId: updated._id,
      otp: newOtp,
      deliveryMode: updated.deliveryMode || 'Home Delivery',
    });

    return res.status(200).json({
      success: true,
      otp: newOtp,
      record: updated,
      list: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const rejectListPayment = async (req, res, next) => {
  try {
    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ success: false, message: 'Grocery list not found' });
    }

    list.paymentStatus = 'Rejected';
    list.paymentRejectionReason = String(
      req.body?.reason || 'Invalid or unverified UPI UTR. Please submit a valid 12-digit UTR.'
    ).trim();
    list.handoverOtp = '';
    list.otpSentAt = null;
    list.otpVerified = false;

    const updated = await list.save();
    return res.status(200).json({
      success: true,
      record: updated,
      list: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyListOtpById = async (req, res, next) => {
  try {
    const trimmedOtp = String(req.body?.otp || '').trim();
    if (!/^\d{4}$/.test(trimmedOtp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP — check customer's WhatsApp",
      });
    }

    const list = await UploadedList.findById(req.params.id);
    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Grocery list not found.',
      });
    }

    if (list.otpVerified) {
      return res.status(400).json({
        success: false,
        message: 'This grocery list OTP has already been verified.',
      });
    }

    if (!list.handoverOtp || list.handoverOtp !== trimmedOtp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP — check customer's WhatsApp",
      });
    }

    list.otpVerified = true;
    list.otpVerifiedAt = new Date();
    list.otpVerifiedByName = list.customerName || '';
    list.status = 'Delivered';
    const updated = await list.save();

    return res.status(200).json({
      success: true,
      list: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyUploadedListOtp = async (req, res, next) => {
  try {
    const trimmedName = String(req.body?.customerName || '').trim();
    const trimmedOtp = String(req.body?.otp || '').trim();

    if (!trimmedName || !trimmedOtp) {
      return res.status(400).json({
        success: false,
        message: 'Both Customer Name and 4-digit Security OTP are required.',
      });
    }

    const nameRegex = new RegExp(escapeRegex(trimmedName), 'i');
    const list = await UploadedList.findOne({
      handoverOtp: trimmedOtp,
      customerName: nameRegex,
    }).sort({ createdAt: -1 });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Invalid Customer Name or Security OTP. Please check and try again.',
      });
    }

    if (list.otpVerified) {
      return res.status(400).json({
        success: false,
        message: 'This grocery list OTP has already been verified.',
      });
    }

    list.otpVerified = true;
    list.otpVerifiedAt = new Date();
    list.otpVerifiedByName = trimmedName;
    list.status = 'Delivered';
    await list.save();

    return res.status(200).json({
      success: true,
      message: 'Verification Success! Grocery list handover confirmed.',
      list,
    });
  } catch (error) {
    return next(error);
  }
};

