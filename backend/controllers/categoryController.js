import Category from '../models/Category.js';

export const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ createdAt: 1 });
    return res.status(200).json(categories);
  } catch (error) {
    return next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const nameEn = String(req.body.nameEn || req.body.name || '').trim();
    const nameTa = String(req.body.nameTa || '').trim();
    const description = String(req.body.description || req.body.shortNote || '').trim();

    if (!nameEn) {
      return res.status(400).json({ message: 'Category English name is required' });
    }

    const exists = await Category.findOne({ nameEn });
    if (exists) {
      return res.status(400).json({ message: 'Category with this name already exists' });
    }

    const category = await Category.create({ nameEn, nameTa, description });
    return res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Category with this name or slug already exists' });
    }
    return next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    return res.status(200).json({ message: 'Category deleted' });
  } catch (error) {
    return next(error);
  }
};
