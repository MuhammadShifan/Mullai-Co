import Order from '../models/Order.js';
import UploadedList from '../models/UploadedList.js';
import PaymentLog from '../models/PaymentLog.js';
import {
  generateUniqueHandoverOtp,
  generateUniquePaymentRefCode,
  validateAndCheckDuplicateUtr,
} from '../utils/paymentVerification.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildWhatsAppOtpUrl = ({ phone, customerName, orderId, otp, deliveryMode }) => {
  const digits = String(phone || '').replace(/\D/g, '');
  const waPhone = digits.length === 10 ? `91${digits}` : digits;
  const text = `Vanakkam ${customerName || 'Customer'}! Your Mullai & Co Order #${orderId} (${
    deliveryMode || 'Order'
  }) Security OTP is: *${otp}*.\nPlease share your Name and this OTP at handover.`;
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
};

const sendOrderOtpToWhatsApp = async ({ phone, customerName, orderId, otp, deliveryMode }) => {
  const whatsappOtpUrl = buildWhatsAppOtpUrl({ phone, customerName, orderId, otp, deliveryMode });
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (token && phoneId) {
    try {
      const digits = String(phone || '').replace(/\D/g, '');
      const to = digits.length === 10 ? `91${digits}` : digits;
      const bodyText = `Vanakkam ${customerName}! Your Mullai & Co Order #${orderId} (${deliveryMode}) Security OTP is: ${otp}. Share your Name & this OTP at handover.`;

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
        console.warn(`[Mullai WhatsApp OTP] Cloud API returned ${resp.status}`);
      }
    } catch (err) {
      console.warn('[Mullai WhatsApp OTP] Cloud API request failed:', err?.message || err);
    }
  } else {
    console.log(
      `[Mullai WhatsApp OTP] To: ${phone} | Customer: ${customerName} | Order: ${orderId} | Security OTP: ${otp}`
    );
  }

  return whatsappOtpUrl;
};

const parseMaybeJson = (val, fallback) => {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val ?? fallback;
};

export const createOrder = async (req, res, next) => {
  try {
    const customer = parseMaybeJson(req.body.customer, {});
    const items = parseMaybeJson(req.body.items, []);
    const {
      deliveryType,
      wholesaleSubtotal,
      totalSavings,
      deliveryCharge,
      payableAmount,
      paymentMethod,
      utrNumber: rawUtr,
    } = req.body;

    if (!customer?.fullName || !customer?.mobile || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Customer details and order items are required' });
    }

    if (!['UPI', 'Card'].includes(paymentMethod)) {
      return res.status(400).json({
        message: 'Only Online Payment (UPI / Card) is accepted — Cash on Delivery is not available.',
      });
    }

    const hasManualUtr = Boolean(String(rawUtr || '').trim());
    const utrNumber = hasManualUtr ? await validateAndCheckDuplicateUtr(rawUtr) : '';
    const paymentScreenshot = req.file
      ? `/uploads/${req.file.filename}`
      : String(req.body.paymentScreenshot || '').trim();

    const year = new Date().getFullYear();
    const orderId = `MUL-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentRefCode = await generateUniquePaymentRefCode();
    const numericPayable = Number(payableAmount) || 0;

    const order = await Order.create({
      orderId,
      user: req.user ? req.user._id : undefined,
      customer,
      deliveryType,
      items,
      wholesaleSubtotal: Number(wholesaleSubtotal) || 0,
      totalSavings: Number(totalSavings) || 0,
      deliveryCharge: Number(deliveryCharge) || 0,
      payableAmount: numericPayable,
      paymentMethod,
      paymentRefCode,
      utrNumber,
      paymentScreenshot,
      paymentStatus: hasManualUtr ? 'Verification Pending' : 'Awaiting Payment',
      orderStatus: 'Placed',
      handoverOtp: '',
      otpSentAt: null,
    });

    await PaymentLog.create({
      paymentRefCode,
      referenceType: 'Order',
      referenceId: order._id,
      referenceDisplayId: order.orderId,
      customerName: customer.fullName,
      customerPhone: customer.mobile,
      amount: numericPayable,
      status: 'Awaiting Payment',
    });

    const safeOrder = order.toObject();
    delete safeOrder.handoverOtp;

    return res.status(201).json(safeOrder);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    return next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      $or: [{ user: req.user._id }, { 'customer.mobile': req.user.mobile }],
    })
      .select('-handoverOtp')
      .sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return next(error);
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return next(error);
  }
};

export const getRecentOrdersTicker = async (req, res, next) => {
  try {
    const [orders, lists] = await Promise.all([
      Order.find()
        .select('customer.fullName deliveryType items createdAt')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      UploadedList.find()
        .select('customerName createdAt')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

    const orderActivities = orders.map((o) => ({
      type: 'order',
      name: o.customer?.fullName || 'Customer',
      deliveryType: o.deliveryType || 'Home Delivery',
      itemCount: Array.isArray(o.items) ? o.items.length : 0,
      createdAt: o.createdAt,
    }));

    const listActivities = lists.map((l) => ({
      type: 'list',
      name: l.customerName || 'Customer',
      createdAt: l.createdAt,
    }));

    const merged = [...orderActivities, ...listActivities]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 20);

    return res.status(200).json(merged);
  } catch (error) {
    return next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (req.body.orderStatus !== undefined) {
      order.orderStatus = req.body.orderStatus;
    }
    if (req.body.paymentStatus !== undefined) {
      order.paymentStatus = req.body.paymentStatus;
    }

    const updated = await order.save();
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const verifyHandoverOtp = async (req, res, next) => {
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
    const order = await Order.findOne({
      handoverOtp: trimmedOtp,
      'customer.fullName': nameRegex,
    }).sort({ createdAt: -1 });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Invalid Customer Name or Security OTP. Please check and try again.',
      });
    }

    if (order.otpVerified) {
      return res.status(400).json({
        success: false,
        message: 'This order OTP has already been verified.',
      });
    }

    order.otpVerified = true;
    order.otpVerifiedAt = new Date();
    order.otpVerifiedByName = trimmedName;
    order.orderStatus = 'Delivered';
    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Verification Success! Order handover confirmed.',
      order,
    });
  } catch (error) {
    return next(error);
  }
};

export const approveOrderPayment = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const newOtp = await generateUniqueHandoverOtp(order.handoverOtp || '');
    order.paymentStatus = 'Paid';
    order.paymentVerifiedAt = new Date();
    order.paymentRejectionReason = '';
    order.handoverOtp = newOtp;
    order.otpSentAt = new Date();
    order.otpVerified = false;

    const updated = await order.save();
    const whatsappOtpUrl = await sendOrderOtpToWhatsApp({
      phone: updated.customer?.mobile,
      customerName: updated.customer?.fullName,
      orderId: updated.orderId,
      otp: newOtp,
      deliveryMode: updated.deliveryType,
    });

    return res.status(200).json({
      success: true,
      otp: newOtp,
      whatsappOtpUrl,
      record: updated,
      order: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const rejectOrderPayment = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.paymentStatus = 'Rejected';
    order.paymentRejectionReason = String(
      req.body?.reason || 'Invalid or unverified UPI UTR. Please submit a valid 12-digit UTR.'
    ).trim();
    order.handoverOtp = '';
    order.otpSentAt = null;
    order.otpVerified = false;

    const updated = await order.save();
    return res.status(200).json({
      success: true,
      record: updated,
      order: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const resubmitOrderUtr = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const utrNumber = await validateAndCheckDuplicateUtr(req.body?.utrNumber);
    order.utrNumber = utrNumber;
    if (req.file) {
      order.paymentScreenshot = `/uploads/${req.file.filename}`;
    }
    order.paymentStatus = 'Verification Pending';
    order.paymentRejectionReason = '';
    order.handoverOtp = '';
    order.otpSentAt = null;

    const updated = await order.save();
    const safeOrder = updated.toObject();
    delete safeOrder.handoverOtp;

    return res.status(200).json({
      success: true,
      order: safeOrder,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return next(error);
  }
};

