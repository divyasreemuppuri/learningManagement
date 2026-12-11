const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');

/**
 * Strips sensitive fields and returns a safe user payload.
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  profileImage: user.profileImage || '',
  bio: user.bio || '',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * Registers a STUDENT (active immediately) or INSTRUCTOR (pending admin approval).
 */
const registerUser = async ({ name, email, password, confirmPassword, role = 'STUDENT' }) => {
  const normalizedRole = String(role || 'STUDENT').toUpperCase();

  if (normalizedRole === 'ADMIN') {
    throw new ApiError(403, 'Public registration as ADMIN is not permitted.');
  }

  if (!['STUDENT', 'INSTRUCTOR'].includes(normalizedRole)) {
    throw new ApiError(422, 'Role must be either STUDENT or INSTRUCTOR.');
  }

  if (password !== confirmPassword) {
    throw new ApiError(422, 'Password and confirm password do not match.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const status = normalizedRole === 'INSTRUCTOR' ? 'PENDING' : 'ACTIVE';

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: normalizedRole,
    status,
  });

  const token = status === 'ACTIVE' ? generateToken(user) : null;
  const message =
    status === 'PENDING'
      ? 'Instructor registration submitted. Your account is pending administrator approval.'
      : 'Registration successful.';

  return {
    user: sanitizeUser(user),
    token,
    message,
  };
};

/**
 * Authenticates a user and returns a JWT if active.
 */
const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status === 'PENDING') {
    throw new ApiError(403, 'Your instructor account is pending administrator approval.');
  }

  if (user.status === 'INACTIVE') {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  if (user.status === 'REJECTED') {
    throw new ApiError(403, 'Your instructor registration was rejected.');
  }

  const token = generateToken(user);
  return {
    user: sanitizeUser(user),
    token,
  };
};

/**
 * Updates the authenticated user's password after verifying their current password.
 */
const changeUserPassword = async (userId, { currentPassword, newPassword, confirmNewPassword }) => {
  if (newPassword !== confirmNewPassword) {
    throw new ApiError(422, 'New password and confirmation do not match.');
  }

  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(422, 'New password must be different from your current password.');
  }

  user.password = newPassword;
  await user.save();
};

module.exports = {
  sanitizeUser,
  registerUser,
  loginUser,
  changeUserPassword,
};
