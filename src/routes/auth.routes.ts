import { Router } from 'express';
import * as c from '../controllers/auth.controller';
import { protect } from '../middleware/auth';

const router = Router();

router.post('/register', c.register);
router.post('/login', c.login);
router.post('/google', c.google);
router.get('/me', protect, c.me);

export default router;
