const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), username: user.username }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: jwtExpiresIn,
  });

// POST /api/v1/user/signup -> 201
exports.signup = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ username }, { email }] }).select('username email');
  if (existing) {
    const field = existing.username === username ? 'username' : 'email';
    logger.warn(`Signup rejected: duplicate ${field}`);
    throw new AppError(409, `A user with this ${field} already exists.`, [
      { field, message: `This ${field} is already registered` },
    ]);
  }

  const user = await User.create({ username, email, password });
  logger.info(`User signed up: ${user.username} (${user._id})`);

  res.status(201).json({
    success: true,
    message: 'User created successfully.',
    data: { user: { _id: user._id, username: user.username, email: user.email, created_at: user.created_at } },
  });
});

// POST /api/v1/user/login -> 200
exports.login = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  const identifier = (email || username || '').toString().trim().toLowerCase();
  const filter = email ? { email: identifier } : { username: identifier };

  const user = await User.findOne(filter).select('+password');
  // Same message for unknown user and wrong password, so attackers cannot discover usernames.
  if (!user || !(await user.comparePassword(password))) {
    logger.warn(`Login failed for "${identifier}" ip=${req.ip}`);
    throw new AppError(401, 'Invalid username/email or password.');
  }

  const token = signToken(user);
  logger.info(`Login succeeded: ${user.username} (${user._id})`);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    token,
    data: { user: { _id: user._id, username: user.username, email: user.email } },
  });
});
