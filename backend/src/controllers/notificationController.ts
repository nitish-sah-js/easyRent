import { Response } from 'express';
import {
  createNotification,
  getNotificationsByUser,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
} from '../services/notificationService';
import { AuthRequest } from '../middleware/auth';

export const create = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { title, message } = req.body;
    const notification = await createNotification(userId, title, message);
    res.status(201).json({ notification });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getAll = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const notifications = await getNotificationsByUser(userId);
    res.json({ notifications });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const markRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    await markAsRead(id);
    res.json({ message: 'Notification marked as read' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const markAllRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    await markAllAsRead(userId);
    res.json({ message: 'All notifications marked as read' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getUnread = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const count = await getUnreadCount(userId);
    res.json({ unreadCount: count });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};