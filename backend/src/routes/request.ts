import { Router } from 'express';
import { create, getOwnerRequests, getTenantRequests, updateStatus, completePayment } from '../controllers/requestController';
import { authMiddleware, ownerOnly, tenantOnly } from '../middleware';

const router = Router();

router.post('/', authMiddleware, tenantOnly, create);
router.get('/owner', authMiddleware, ownerOnly, getOwnerRequests);
router.get('/tenant', authMiddleware, tenantOnly, getTenantRequests);
router.put('/:id', authMiddleware, ownerOnly, updateStatus);
router.post('/:id/payment', authMiddleware, tenantOnly, completePayment);

export default router;