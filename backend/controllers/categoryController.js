const Category = require('../models/Category');
const Course = require('../models/Course');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getUploadedFileUrl } = require('../middleware/uploadMiddleware');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();

  const courseCounts = await Course.aggregate([
    { $match: { status: 'PUBLISHED' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(courseCounts.map((c) => [c._id.toString(), c.count]));

  const enriched = categories.map((cat) => ({
    ...cat,
    courseCount: countMap.get(cat._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    data: { categories: enriched },
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const existing = await Category.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
  if (existing) {
    throw new ApiError(409, 'A category with this name already exists.');
  }

  const image = req.file ? getUploadedFileUrl(req.file, 'categories') : req.body.image || '';

  const category = await Category.create({
    name: name.trim(),
    description: description ? description.trim() : '',
    image,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: { category },
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  if (req.body.name !== undefined) {
    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      name: new RegExp(`^${req.body.name.trim()}$`, 'i'),
    });
    if (duplicate) {
      throw new ApiError(409, 'Another category with this name already exists.');
    }
    category.name = req.body.name.trim();
  }

  if (req.body.description !== undefined) {
    category.description = req.body.description.trim();
  }

  if (req.file) {
    category.image = getUploadedFileUrl(req.file, 'categories');
  } else if (req.body.image !== undefined) {
    category.image = req.body.image;
  }

  await category.save();

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    data: { category },
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const linkedCourses = await Course.countDocuments({ category: category._id });
  if (linkedCourses > 0) {
    throw new ApiError(409, 'Cannot delete a category that is currently assigned to courses.');
  }

  await category.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
