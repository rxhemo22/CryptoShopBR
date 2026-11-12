import type { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: 'customer' | 'admin';
        email: string;
      };
    }
  }
}

export {};
