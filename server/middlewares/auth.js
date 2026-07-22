import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'ksk-jwt-secret-change-in-production';

export function requireAuth(roles = []) {
  return (req, res, next) => {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is required.',
        data: null,
        error: 'unauthorized',
        timestamp: new Date().toISOString()
      });
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;

      if (roles.length > 0 && !roles.includes(decoded.role)) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to access this resource.',
          data: null,
          error: 'forbidden',
          timestamp: new Date().toISOString()
        });
      }

      next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Token is invalid or expired. Please log in again.',
        data: null,
        error: 'invalid_token',
        timestamp: new Date().toISOString()
      });
    }
  };
}
