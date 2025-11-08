import { Request, Response, NextFunction } from 'express';
import { AuthService, AuthPayload } from '../services/authService';

export interface AuthenticatedRequest extends Request {
  agent?: AuthPayload;
}

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  const payload = AuthService.verifyToken(token);
  if (!payload) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }

  req.agent = payload;
  next();
};

export const requireRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.agent) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.agent.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

export const requireAdmin = requireRole(['ADMIN', 'SUPERVISOR']);
export const requireAgent = requireRole(['AGENT', 'ADMIN', 'SUPERVISOR']);