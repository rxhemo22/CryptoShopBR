import { Router } from 'express';
import type { Request, Response } from 'express';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read version from package.json
let version = '1.0.0';
try {
  const pkg = JSON.parse(
    readFileSync(path.resolve(__dirname, '../../package.json'), 'utf-8'),
  );
  version = pkg.version ?? version;
} catch {
  // ignore
}

router.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version,
      environment: process.env.NODE_ENV ?? 'development',
    },
  });
});

export default router;
