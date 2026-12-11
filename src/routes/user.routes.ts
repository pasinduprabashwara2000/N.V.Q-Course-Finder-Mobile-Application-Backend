import { Router } from 'express';
import * as c from '../controllers/user.controller';
import { protect, restrictTo } from '../middleware/auth';

const router = Router();

router.use(protect);

router.patch('/me', c.updateMe);
router.get('/me/saved', c.getSaved);
router.post('/me/saved/:courseId', c.saveCourse);
router.delete('/me/saved/:courseId', c.unsaveCourse);

// Admin only
router.get('/', restrictTo('Admin'), c.listUsers);
router.patch('/:id/active', restrictTo('Admin'), c.setActive);

export default router;
