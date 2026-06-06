import { pool } from '../config/database';
import { PropertyCreateInput, PropertyType } from '../models';
import { uploadToS3 } from '../config/s3';

export const createProperty = async (input: PropertyCreateInput & { pics?: string[] }) => {
  const { owner_id, location, pics, type, no_of_rooms, no_of_flats } = input;

  const result = await pool.query(
    `INSERT INTO properties (owner_id, location, pics, type, no_of_rooms, no_of_flats)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [owner_id, JSON.stringify(location), pics || [], type, no_of_rooms, no_of_flats]
  );

  return result.rows[0];
};

export const getPropertiesByOwner = async (ownerId: string) => {
  const result = await pool.query(
    'SELECT * FROM properties WHERE owner_id = $1 ORDER BY created_at DESC',
    [ownerId]
  );
  return result.rows;
};

export const getPropertyById = async (id: string) => {
  const result = await pool.query('SELECT * FROM properties WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const updateProperty = async (id: string, updates: Partial<PropertyCreateInput>) => {
  const { location, pics, type, no_of_rooms, no_of_flats } = updates;

  const result = await pool.query(
    `UPDATE properties SET
       location = COALESCE($2, location),
       pics = COALESCE($3, pics),
       type = COALESCE($4, type),
       no_of_rooms = COALESCE($5, no_of_rooms),
       no_of_flats = COALESCE($6, no_of_flats),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING *`,
    [id, location ? JSON.stringify(location) : null, pics, type, no_of_rooms, no_of_flats]
  );

  return result.rows[0];
};

export const deleteProperty = async (id: string) => {
  await pool.query('DELETE FROM properties WHERE id = $1', [id]);
};

export const searchProperties = async (filters: {
  city?: string;
  area?: string;
  type?: PropertyType;
  minRent?: number;
  maxRent?: number;
  minRooms?: number;
  maxRoommates?: number;
  gender?: string;
  maritalStatus?: string;
  occupation?: string;
}) => {
  let query = 'SELECT p.* FROM properties p';
  const params: any[] = [];
  let paramIndex = 1;

  if (filters.type === 'room') {
    query += ' LEFT JOIN rooms r ON p.id = r.property_id';
  } else if (filters.type === 'flat') {
    query += ' LEFT JOIN flats f ON p.id = f.property_id';
  }

  query += ' WHERE 1=1';

  if (filters.city) {
    query += ` AND p.location->>'city' ILIKE $${paramIndex}`;
    params.push(`%${filters.city}%`);
    paramIndex++;
  }

  if (filters.area) {
    query += ` AND p.location->>'area' ILIKE $${paramIndex}`;
    params.push(`%${filters.area}%`);
    paramIndex++;
  }

  if (filters.type === 'room') {
    if (filters.minRent) {
      query += ` AND r.rent_price >= $${paramIndex}`;
      params.push(filters.minRent);
      paramIndex++;
    }
    if (filters.maxRent) {
      query += ` AND r.rent_price <= $${paramIndex}`;
      params.push(filters.maxRent);
      paramIndex++;
    }
    if (filters.gender) {
      query += ` AND r.expected_tenant->>'gender' = $${paramIndex}`;
      params.push(filters.gender);
      paramIndex++;
    }
    if (filters.maritalStatus) {
      query += ` AND r.expected_tenant->>'marital_status' = $${paramIndex}`;
      params.push(filters.maritalStatus);
      paramIndex++;
    }
    if (filters.occupation) {
      query += ` AND r.expected_tenant->>'occupation' = $${paramIndex}`;
      params.push(filters.occupation);
      paramIndex++;
    }
    if (filters.maxRoommates) {
      query += ` AND r.expected_tenant->>'max_roommates' >= $${paramIndex}`;
      params.push(filters.maxRoommates);
      paramIndex++;
    }
  } else if (filters.type === 'flat') {
    if (filters.minRent) {
      query += ` AND f.rent_price >= $${paramIndex}`;
      params.push(filters.minRent);
      paramIndex++;
    }
    if (filters.maxRent) {
      query += ` AND f.rent_price <= $${paramIndex}`;
      params.push(filters.maxRent);
      paramIndex++;
    }
  }

  query += ' GROUP BY p.id ORDER BY p.created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
};