import Order from '../models/Order.js';

export const createOrder = async (req, res, next) => {
  try {
    const {
      customer,
      deliveryType,
      items,
      wholesaleSubtotal,
      totalSavings,
      deliveryCharge,
      payableAmount,
      paymentMethod,
      paymentStatus,
    } = req.body;

    if (!customer?.fullName || !customer?.mobile || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Customer details and order items are required' });
    }

    const year = new Date().getFullYear();
    const orderId = `MUL-${year}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await Order.create({
      orderId,
      user: req.user ? req.user._id : undefined,
      customer,
      deliveryType,
      items,
      wholesaleSubtotal,
      totalSavings: totalSavings || 0,
      deliveryCharge: deliveryCharge || 0,
      payableAmount,
      paymentMethod,
      paymentStatus: paymentStatus || 'Pending',
      orderStatus: 'Placed',
    });

    return res.status(201).json(order);
  } catch (error) {
    return next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      $or: [{ user: req.user._id }, { 'customer.mobile': req.user.mobile }],
    }).sort({ createdAt: -1 });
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
    const orders = await Order.find()
      .select('customer.fullName deliveryType items')
      .sort({ createdAt: -1 })
      .limit(20);

    const safeTicker = orders.map((o) => ({
      name: o.customer?.fullName || 'Customer',
      deliveryType: o.deliveryType || 'Home Delivery',
      itemCount: Array.isArray(o.items) ? o.items.length : 0,
    }));

    return res.status(200).json(safeTicker);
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

