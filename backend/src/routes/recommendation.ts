import { Router } from 'express';
import { getRecommendedProperties } from '../controllers/recommendationController';
import { authMiddleware } from '../middleware';

const router = Router();

router.get('/', authMiddleware, getRecommendedProperties);

export default router;