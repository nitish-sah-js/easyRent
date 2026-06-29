import { pool } from '../config/database';
import { RentalRequestCreateInput, RequestStatus } from '../models';
import { sendEmail } from '../config/email';
import { withPicUrlsMany } from './propertyService';

export const createRequest = async (input: RentalRequestCreateInput) => {
  const { property_id, tenant_id } = input;

  const existingRequest = await pool.query(
    'SELECT id FROM rental_requests WHERE property_id = $1 AND tenant_id = $2 AND status != $3',
    [property_id, tenant_id, 'rejected']
  );

  if (existingRequest.rows.length > 0) {
    throw new Error('You already have an active request for this property');
  }

  const result = await pool.query(
    `INSERT INTO rental_requests (property_id, tenant_id)
     VALUES ($1, $2)
     RETURNING *`,
    [property_id, tenant_id]
  );

  const property = await pool.query('SELECT owner_id FROM properties WHERE id = $1', [property_id]);
  const tenant = await pool.query('SELECT name, email FROM users WHERE id = $1', [tenant_id]);

  if (property.rows.length > 0 && tenant.rows.length > 0) {
    const ownerId = property.rows[0].owner_id;
    const notificationMessage = `${tenant.rows[0].name} has requested to rent your property.`;

    await pool.query(
      'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [ownerId, 'New Rental Request', notificationMessage]
    );

    const owner = await pool.query('SELECT email FROM users WHERE id = $1', [ownerId]);
    if (owner.rows.length > 0) {
      await sendEmail(
        owner.rows[0].email,
        'New Rental Request',
        `<p>${notificationMessage}</p><p>Log in to your dashboard to review the request.</p>`
      );
    }
  }

  return result.rows[0];
};

export const getRequestsByOwner = async (ownerId: string) => {
  const result = await pool.query(
    `SELECT rr.*, p.location, p.type, p.pics, u.name as tenant_name, u.email as tenant_email
     FROM rental_requests rr
     JOIN properties p ON rr.property_id = p.id
     JOIN users u ON rr.tenant_id = u.id
     WHERE p.owner_id = $1
     ORDER BY rr.created_at DESC`,
    [ownerId]
  );
  return withPicUrlsMany(result.rows);
};

export const getRequestsByTenant = async (tenantId: string) => {
  const result = await pool.query(
    `SELECT rr.*, p.location, p.type, p.pics
     FROM rental_requests rr
     JOIN properties p ON rr.property_id = p.id
     WHERE rr.tenant_id = $1
     ORDER BY rr.created_at DESC`,
    [tenantId]
  );
  return withPicUrlsMany(result.rows);
};

export const updateRequestStatus = async (
  requestId: string,
  ownerId: string,
  status: RequestStatus,
  meetingTime?: Date
) => {
  const result = await pool.query(
    `UPDATE rental_requests SET
       status = $2,
       meeting_time = COALESCE($3, meeting_time),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND property_id IN (SELECT id FROM properties WHERE owner_id = $4)
     RETURNING *`,
    [requestId, status, meetingTime, ownerId]
  );

  const request = result.rows[0];
  if (!request) {
    return null;
  }

  const tenant = await pool.query('SELECT email, name FROM users WHERE id = $1', [request.tenant_id]);

  if (tenant.rows.length > 0) {
    const statusMessage: Record<string, string> = {
      approved: 'Your request has been approved! The owner will contact you to schedule a meeting.',
      rejected: 'Your request has been rejected. You can search for other properties.',
      meeting_scheduled: `Meeting scheduled for ${meetingTime ? new Date(meetingTime).toLocaleString() : 'the scheduled time'}.`,
    };

    await pool.query(
      'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [request.tenant_id, `Request ${status.replace('_', ' ')}`, statusMessage[status] || status]
    );

    await sendEmail(
      tenant.rows[0].email,
      `Rental Request ${status.replace('_', ' ')}`,
      `<p>Hi ${tenant.rows[0].name},</p><p>${statusMessage[status]}</p>`
    );
  }

  return result.rows[0];
};

export const markPaymentCompleted = async (requestId: string, tenantId: string) => {
  const result = await pool.query(
    `UPDATE rental_requests SET
       payment_completed = TRUE,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND tenant_id = $2
     RETURNING *`,
    [requestId, tenantId]
  );
  return result.rows[0] || null;
};