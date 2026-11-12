import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

const router = Router();

// GET /api/categories — List all categories (public)
router.get('/', async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// GET /api/categories/:slug — Get category by slug (public)
router.get('/:slug', async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// POST /api/categories — Create category (admin)
router.post('/', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// PUT /api/categories/:id — Update category (admin)
router.put('/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

// DELETE /api/categories/:id — Delete category (admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.status(501).json({ success: false, message: 'Not yet implemented' });
});

export default router;
