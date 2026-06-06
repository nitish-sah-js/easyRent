import { Router } from 'express';
import { registerUser, loginUser, getProfile, updatePreference, getPreference } from '../controllers/authController';
import { authMiddleware, registerValidation, loginValidation, validate } from '../middleware';

const router = Router();

router.post('/register', registerValidation, validate, registerUser);
router.post('/login', loginValidation, validate, loginUser);
router.get('/profile', authMiddleware, getProfile);
router.put('/preferences', authMiddleware, updatePreference);
router.get('/preferences', authMiddleware, getPreference);

export default router;