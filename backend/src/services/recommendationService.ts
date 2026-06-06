import { pool } from '../config/database';

export const getRecommendations = async (userId: string) => {
  const preferenceResult = await pool.query(
    'SELECT * FROM user_preferences WHERE user_id = $1',
    [userId]
  );

  if (preferenceResult.rows.length === 0) {
    return [];
  }

  const preference = preferenceResult.rows[0];
  let query = 'SELECT p.*, ';
  const params: any[] = [];
  let paramIndex = 1;

  if (preference.preference === 'room' || preference.preference === 'any') {
    query += `MIN(r.rent_price) as min_rent, 'room' as matched_type `;
  }
  if (preference.preference === 'flat' || preference.preference === 'any') {
    if (preference.preference !== 'room' && preference.preference !== 'any') {
      query += `f.rent_price as min_rent, 'flat' as matched_type `;
    } else {
      query += `MIN(f.rent_price) as flat_min_rent `;
    }
  }

  query += `FROM properties p `;

  if (preference.preference === 'room' || preference.preference === 'any') {
    query += `LEFT JOIN rooms r ON p.id = r.property_id `;
  }
  if (preference.preference === 'flat' || preference.preference === 'any') {
    query += `LEFT JOIN flats f ON p.id = f.property_id `;
  }

  query += `WHERE 1=1 `;

  if (preference.budget > 0) {
    if (preference.preference === 'room') {
      query += `AND r.rent_price <= $${paramIndex} `;
    } else if (preference.preference === 'flat') {
      query += `AND f.rent_price <= $${paramIndex} `;
    } else {
      query += `AND (r.rent_price <= $${paramIndex} OR f.rent_price <= $${paramIndex}) `;
    }
    params.push(preference.budget);
    paramIndex++;
  }

  if (preference.gender && preference.gender !== 'any') {
    if (preference.preference === 'room' || preference.preference === 'any') {
      query += `AND (r.expected_tenant->>'gender' = 'any' OR r.expected_tenant->>'gender' = $${paramIndex}) `;
      params.push(preference.gender);
      paramIndex++;
    }
  }

  if (preference.marital_status && preference.marital_status !== 'any') {
    if (preference.preference === 'room' || preference.preference === 'any') {
      query += `AND (r.expected_tenant->>'marital_status' = 'any' OR r.expected_tenant->>'marital_status' = $${paramIndex}) `;
      params.push(preference.marital_status);
      paramIndex++;
    }
  }

  if (preference.roommates && preference.roommates > 0) {
    if (preference.preference === 'room' || preference.preference === 'any') {
      query += `AND r.expected_tenant->>'max_roommates' >= $${paramIndex} `;
      params.push(preference.roommates);
      paramIndex++;
    }
  }

  query += `GROUP BY p.id ORDER BY p.created_at DESC LIMIT 20`;

  const result = await pool.query(query, params);
  return result.rows;
};