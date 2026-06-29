import { Request, Response } from 'express';
import { searchPlaces, reverseGeocode } from '../services/locationService';

export const search = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, limit } = req.query;
    if (typeof q !== 'string' || q.trim().length === 0) {
      res.status(400).json({ error: 'q is required' });
      return;
    }
    const parsedLimit = limit ? Math.min(10, Math.max(1, parseInt(limit as string, 10) || 5)) : 5;
    const results = await searchPlaces(q, parsedLimit);
    res.json({ results });
  } catch (error: any) {
    res.status(502).json({ error: error.message || 'Location search failed' });
  }
};

export const reverse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { latitude, longitude } = req.query;
    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: 'latitude and longitude are required' });
      return;
    }
    const lat = parseFloat(latitude as string);
    const lng = parseFloat(longitude as string);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      res.status(400).json({ error: 'latitude and longitude must be numeric' });
      return;
    }
    const result = await reverseGeocode(lat, lng);
    res.json(result);
  } catch (error: any) {
    res.status(502).json({ error: error.message || 'Reverse geocoding failed' });
  }
};