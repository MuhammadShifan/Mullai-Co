import UploadedList from '../models/UploadedList.js';

export const createUploadedList = async (req, res, next) => {
  try {
    const { customerName, mobile, address, extraItems } = req.body;
    if (!customerName || !mobile) {
      return res.status(400).json({ message: 'Customer name and mobile number are required' });
    }

    let listImageUrl = req.body.listImage || '';
    if (req.file) {
      listImageUrl = `/uploads/${req.file.filename}`;
    }

    const created = await UploadedList.create({
      customerName: String(customerName).trim(),
      mobile: String(mobile).trim(),
      address: String(address || '').trim(),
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
      .select('-listImage')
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

