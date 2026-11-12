import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// POST /api/payments/create — Create a Coinbase Commerce charge
router.post('/create', authenticateToken, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// GET /api/payments/:id/status — Get payment status
router.get('/:id/status', authenticateToken, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

export default router;
