const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const cloudinary = require('../config/cloudinary');

exports.getProfile = async (req, res, next) => {
  const user = await User.findById(req.user.id).select('-refreshToken -passwordResetToken -emailVerifyToken');
  res.status(200).json({ success: true, user });
};

exports.updateProfile = async (req, res, next) => {
  const allowed = ['name', 'phone', 'profileImage'];
  const updates = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  });
  if (req.file) {
    try {
      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'ecom/profiles' },
          (err, result) => (err ? reject(err) : resolve(result))
        );
        stream.end(req.file.buffer);
      });
      updates.profileImage = uploadResult.secure_url;
    } catch (err) {
      return next(new AppError('Image upload failed', 400));
    }
  }
  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
    runValidators: true,
  }).select('-password -refreshToken');
  res.status(200).json({ success: true, user });
};

exports.changePassword = async (req, res, next) => {
  const user = await User.findById(req.user.id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    return next(new AppError('Current password is incorrect', 400));
  }
  user.password = req.body.newPassword;
  await user.save();
  res.status(200).json({ success: true, message: 'Password updated successfully' });
};
