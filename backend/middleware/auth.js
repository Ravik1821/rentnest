import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findOne({ userId: decoded.userId });

    if (!user) {
      return res.status(401).json({ message: 'Invalid authentication' });
    }

    req.user = {
      userId: user.userId,
      name: user.name,
      role: user.role
    };

    next();
  } catch (error) {
    console.error("Authentication Error:", error);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Same verification as `authenticate`, but a missing or invalid token does not
// reject the request: req.user is simply left undefined. Used by public pages
// that show a slightly richer payload to signed-in visitors (e.g. the property
// review list, which flags the viewer's own review).
export const optionalAuthenticate = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findOne({ userId: decoded.userId });

    if (user) {
      req.user = {
        userId: user.userId,
        name: user.name,
        role: user.role
      };
    }
  } catch (error) {
    console.error("Optional Authentication Error:", error);
  }

  next();
};

export const authorize = (roles = []) => {  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    next();
  };
};
