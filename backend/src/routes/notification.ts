import { Router } from 'express';
import { create, getAll, markRead, markAllRead, getUnread } from '../controllers/notificationController';
import { authMiddleware } from '../middleware';

const router = Router();

router.post('/', authMiddleware, create);
router.get('/', authMiddleware, getAll);
router.get('/unread', authMiddleware, getUnread);
router.put('/:id/read', authMiddleware, markRead);
router.put('/read-all', authMiddleware, markAllRead);

export default router;