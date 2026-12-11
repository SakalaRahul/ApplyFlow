import { verifyAccessToken } from '../config/jwt.js';

const authMiddleware = (req, res, next) => {
  const authorization = req.get('Authorization');
  const tokenMatch = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!tokenMatch) {
    return res.status(401).json({
      success: false,
      message: 'A valid Bearer token is required.',
    });
  }

  try {
    const payload = verifyAccessToken(tokenMatch[1]);

    if (typeof payload === 'string' || !payload.sub) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token.',
      });
    }

    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
};

export default authMiddleware;
