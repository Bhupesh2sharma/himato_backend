import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../types/user.types';

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ 
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}` 
      });
      return;
    }

    next();
  };
};

export const requireTraveler = requireRole('traveler');
export const requireAgent = requireRole('travel_agent');

