import jwt from 'jsonwebtoken';
import User from '../models/user.js';

export const protect = async (req, res, next) => {
  let token;

  // Temporary bypass for Chrome Extension and YouTube during local testing
  const origin = req.headers.origin || '';
  if (origin.startsWith('chrome-extension://') || origin.includes('youtube.com')) {
    req.user = await User.findOne().select('-password');
    // If no user exists in DB yet, use a mock user
    if (!req.user) {
      req.user = { _id: '123456789012345678901234', name: 'Test User', role: 'user' };
    }
    return next();
  }

  // Check if token exists in cookies
  if (req.cookies && req.cookies.token) {
    try {
      // Extract token from cookie
      token = req.cookies.token;

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Find user by ID and attach to request object (excluding password)
      req.user = await User.findById(decoded.userId).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      return next();
    } catch (error) {
      console.error('Not authorized, token failed:', error);
      return res.status(401).json({ message: 'Not authorized, invalid token' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};
