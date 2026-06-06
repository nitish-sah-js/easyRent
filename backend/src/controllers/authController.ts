import { Request, Response } from 'express';
import { register, login, getUserById, updateUserPreference, getUserPreference } from '../services/authService';
import { AuthRequest } from '../middleware/auth';

export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, name, password, role } = req.body;
    const user = await register({ email, name, password, role });
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    const result = await login(email, password);
    res.json({ message: 'Login successful', ...result });
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const user = await getUserById(userId);
    res.json({ user });
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
};

export const updatePreference = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const preferences = req.body;
    const result = await updateUserPreference(userId, preferences);
    res.json({ message: 'Preferences updated', preferences: result });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getPreference = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const preferences = await getUserPreference(userId);
    res.json({ preferences: preferences || {} });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};