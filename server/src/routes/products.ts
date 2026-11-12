import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

const router = Router();

// GET /api/products — List/search products (public)
router.get('/', optionalAuth, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// GET /api/products/:slug — Get product by slug (public)
router.get('/:slug', optionalAuth, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// POST /api/products — Create product (admin)
router.post('/', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// PUT /api/products/:id — Update product (admin)
router.put('/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// DELETE /api/products/:id — Delete product (admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

export default router;
