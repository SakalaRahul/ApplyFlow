import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is required.');
  }

  return secret;
};

export const validateJwtConfig = () => {
  getJwtSecret();
};

export const createAccessToken = (userId) =>
  jwt.sign({ sub: userId }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });

export const verifyAccessToken = (token) =>
  jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  });
