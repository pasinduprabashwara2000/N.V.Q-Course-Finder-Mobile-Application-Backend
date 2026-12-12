import { Router } from 'express';
import * as c from '../controllers/institute.controller';
import * as r from '../controllers/review.controller';
import { protect, restrictTo } from '../middleware/auth';

const router = Router();

router.get('/', c.list);
router.get('/:id', c.get);
router.post('/', protect, restrictTo('Admin'), c.create);
router.put('/:id', protect, restrictTo('Admin'), c.update);
router.delete('/:id', protect, restrictTo('Admin'), c.remove);

// Reviews
router.get('/:id/reviews', r.list);
router.post('/:id/reviews', protect, r.upsert);
router.delete('/:id/reviews/me', protect, r.removeMine);

export default router;
