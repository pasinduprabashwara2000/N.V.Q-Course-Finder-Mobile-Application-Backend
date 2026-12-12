import { Router } from 'express';
import * as c from '../controllers/course.controller';
import { protect, restrictTo } from '../middleware/auth';

const router = Router();

router.get('/', c.list);
router.get('/filters', c.filters); // must stay above '/:id'
router.get('/:id', c.get);
router.post('/', protect, restrictTo('Admin'), c.create);
router.put('/:id', protect, restrictTo('Admin'), c.update);
router.delete('/:id', protect, restrictTo('Admin'), c.remove);

export default router;
