import { Router } from 'express';
import type { Request, Response } from 'express';
import express from 'express';

const router = Router();

// POST /api/webhooks/coinbase — Coinbase Commerce webhook
// Note: raw body needed for signature verification; use express.raw()
router.post(
  '/coinbase',
  express.raw({ type: 'application/json' }),
  async (req: Request, res: Response) => {
    // TODO: Implement webhook handler with signature verification
    res.status(501).json({ success: false, message: 'Not yet implemented' });
  },
);

export default router;
