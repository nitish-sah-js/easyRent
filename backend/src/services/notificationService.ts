import { pool } from '../config/database';

export const createNotification = async (userId: string, title: string, message: string) => {
  const result = await pool.query(
    'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3) RETURNING *',
    [userId, title, message]
  );
  return result.rows[0];
};

export const getNotificationsByUser = async (userId: string, limit = 50) => {
  const result = await pool.query(
    'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
    [userId, limit]
  );
  return result.rows;
};

export const markAsRead = async (notificationId: string) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [notificationId]);
};

export const markAllAsRead = async (userId: string) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [userId]);
};

export const getUnreadCount = async (userId: string) => {
  const result = await pool.query(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );
  return parseInt(result.rows[0].count);
};