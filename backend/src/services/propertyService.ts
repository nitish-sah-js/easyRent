import { pool } from '../config/database';
import { PropertyCreateInput, PropertyType } from '../models';
import { uploadToS3, getSignedDownloadUrl } from '../config/s3';
import { config } from '../config';
import { generateId } from '../utils/helpers';

const isS3Configured = (): boolean =>
  Boolean(config.aws.bucket && config.aws.accessKeyId && config.aws.secretAccessKey);

// `pics` stores object keys; turn them into time-limited signed URLs for the client.
const signPics = async (pics?: string[]): Promise<string[]> => {
  if (!pics || pics.length === 0) return [];
  return Promise.all(pics.map((key) => (key.startsWith('http') ? Promise.resolve(key) : getSignedDownloadUrl(key))));
};

export const withPicUrls = async (row: any) => {
  if (!row) return row;
  return { ...row, pic_urls: await signPics(row.pics) };
};

export const withPicUrlsMany = async (rows: any[]) => Promise.all(rows.map(withPicUrls));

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
  return withPicUrlsMany(result.rows);
};

export const getPropertyById = async (id: string) => {
  const result = await pool.query('SELECT * FROM properties WHERE id = $1', [id]);
  return result.rows[0] ? withPicUrls(result.rows[0]) : null;
};

export const updateProperty = async (id: string, ownerId: string, updates: Partial<PropertyCreateInput>) => {
  const { location, pics, type, no_of_rooms, no_of_flats } = updates;

  const result = await pool.query(
    `UPDATE properties SET
       location = COALESCE($2, location),
       pics = COALESCE($3, pics),
       type = COALESCE($4, type),
       no_of_rooms = COALESCE($5, no_of_rooms),
       no_of_flats = COALESCE($6, no_of_flats),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND owner_id = $7
     RETURNING *`,
    [id, location ? JSON.stringify(location) : null, pics, type, no_of_rooms, no_of_flats, ownerId]
  );

  return result.rows[0] || null;
};

export const deleteProperty = async (id: string, ownerId: string): Promise<boolean> => {
  const result = await pool.query('DELETE FROM properties WHERE id = $1 AND owner_id = $2', [id, ownerId]);
  return (result.rowCount ?? 0) > 0;
};

export const uploadPropertyImages = async (
  images: { data: string; mimeType: string }[]
): Promise<string[]> => {
  if (!isS3Configured()) {
    throw new Error('Image storage is not configured. Set the AWS S3 environment variables.');
  }

  const keys: string[] = [];

  for (const image of images) {
    const base64 = image.data.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64, 'base64');
    const extension = (image.mimeType.split('/')[1] || 'jpg').toLowerCase();
    const key = `properties/${generateId()}.${extension}`;
    await uploadToS3(buffer, key, image.mimeType);
    keys.push(key);
  }

  return keys;
};

export const searchProperties = async (filters: {
  city?: string;
  area?: string;
  district?: string;
  type?: PropertyType;
  minRent?: number;
  maxRent?: number;
  minRooms?: number;
  maxRoommates?: number;
  gender?: string;
  maritalStatus?: string;
  occupation?: string;
}) => {
  let query = 'SELECT p.*';
  const params: any[] = [];
  let paramIndex = 1;

  if (filters.type === 'room') {
    query += ', MIN(r.rent_price) AS rent_price FROM properties p LEFT JOIN rooms r ON p.id = r.property_id';
  } else if (filters.type === 'flat') {
    query += ', MIN(f.rent_price) AS rent_price FROM properties p LEFT JOIN flats f ON p.id = f.property_id';
  } else {
    query += ' FROM properties p';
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

  if (filters.district) {
    query += ` AND p.location->>'district' ILIKE $${paramIndex}`;
    params.push(`%${filters.district}%`);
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
    if (filters.minRooms) {
      query += ` AND f.no_of_rooms >= $${paramIndex}`;
      params.push(filters.minRooms);
      paramIndex++;
    }
  }

  query += ' GROUP BY p.id ORDER BY p.created_at DESC';

  const result = await pool.query(query, params);
  return withPicUrlsMany(result.rows);
};
