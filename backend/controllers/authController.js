import User from '../models/User.js';
import { createAccessToken } from '../config/jwt.js';

const createAuthResponse = (user) => ({
  success: true,
  token: createAccessToken(user._id.toString()),
  tokenType: 'Bearer',
  user: {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
  },
});

export const register = async (req, res) => {
  try {
    const user = await User.create({
      fullName: req.body.fullName,
      phone: req.body.phone,
      email: req.body.email,
      password: req.body.password,
    });

    return res.status(201).json(createAuthResponse(user));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    throw error;
  }
};

export const login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select(
    '+password',
  );

  if (!user || !(await user.comparePassword(req.body.password))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  return res.status(200).json(createAuthResponse(user));
};
export const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.userId).select('email fullName');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found.',
    });
  }

  return res.status(200).json({
    success: true,
    user: {
      id: user._id.toString(),
      email: user.email,
      fullName: user.fullName,
    },
  });
};
