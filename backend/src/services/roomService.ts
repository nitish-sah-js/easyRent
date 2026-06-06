import { pool } from '../config/database';
import { RoomCreateInput, FlatCreateInput } from '../models';

export const createRoom = async (input: RoomCreateInput) => {
  const { property_id, size, rent_price, expected_tenant } = input;

  const result = await pool.query(
    `INSERT INTO rooms (property_id, size, rent_price, expected_tenant)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [property_id, size, rent_price, JSON.stringify(expected_tenant)]
  );

  await pool.query(
    'UPDATE properties SET room_desc_id = $1 WHERE id = $2',
    [result.rows[0].id, property_id]
  );

  return result.rows[0];
};

export const getRoomsByProperty = async (propertyId: string) => {
  const result = await pool.query(
    'SELECT * FROM rooms WHERE property_id = $1 ORDER BY created_at DESC',
    [propertyId]
  );
  return result.rows;
};

export const updateRoom = async (id: string, updates: Partial<RoomCreateInput>) => {
  const { size, rent_price, expected_tenant } = updates;

  const result = await pool.query(
    `UPDATE rooms SET
       size = COALESCE($2, size),
       rent_price = COALESCE($3, rent_price),
       expected_tenant = COALESCE($4, expected_tenant),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING *`,
    [id, size, rent_price, expected_tenant ? JSON.stringify(expected_tenant) : null]
  );

  return result.rows[0];
};

export const deleteRoom = async (id: string) => {
  await pool.query('DELETE FROM rooms WHERE id = $1', [id]);
};

export const createFlat = async (input: FlatCreateInput) => {
  const { property_id, rent_price, no_of_rooms, bathrooms, kitchens, tenant_expectations } = input;

  const result = await pool.query(
    `INSERT INTO flats (property_id, rent_price, no_of_rooms, bathrooms, kitchens, tenant_expectations)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [property_id, rent_price, no_of_rooms, bathrooms, kitchens, JSON.stringify(tenant_expectations)]
  );

  await pool.query(
    'UPDATE properties SET flat_desc_id = $1 WHERE id = $2',
    [result.rows[0].id, property_id]
  );

  return result.rows[0];
};

export const getFlatsByProperty = async (propertyId: string) => {
  const result = await pool.query(
    'SELECT * FROM flats WHERE property_id = $1 ORDER BY created_at DESC',
    [propertyId]
  );
  return result.rows;
};

export const updateFlat = async (id: string, updates: Partial<FlatCreateInput>) => {
  const { rent_price, no_of_rooms, bathrooms, kitchens, tenant_expectations } = updates;

  const result = await pool.query(
    `UPDATE flats SET
       rent_price = COALESCE($2, rent_price),
       no_of_rooms = COALESCE($3, no_of_rooms),
       bathrooms = COALESCE($4, bathrooms),
       kitchens = COALESCE($5, kitchens),
       tenant_expectations = COALESCE($6, tenant_expectations),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING *`,
    [id, rent_price, no_of_rooms, bathrooms, kitchens, tenant_expectations ? JSON.stringify(tenant_expectations) : null]
  );

  return result.rows[0];
};

export const deleteFlat = async (id: string) => {
  await pool.query('DELETE FROM flats WHERE id = $1', [id]);
};