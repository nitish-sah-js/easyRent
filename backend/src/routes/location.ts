import { Router } from 'express';
import { authMiddleware } from '../middleware';
import { locationController } from '../controllers';

const router = Router();

router.get('/search', authMiddleware, locationController.search);
router.get('/reverse', authMiddleware, locationController.reverse);

export default router;