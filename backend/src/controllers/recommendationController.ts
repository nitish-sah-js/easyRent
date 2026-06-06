import { Response } from 'express';
import { getRecommendations } from '../services/recommendationService';
import { AuthRequest } from '../middleware/auth';

export const getRecommendedProperties = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const properties = await getRecommendations(userId);
    res.json({ properties });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};