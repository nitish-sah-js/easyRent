import { pool } from '../config/database';
import { withPicUrlsMany } from './propertyService';

export const getRecommendations = async (userId: string) => {
  const preferenceResult = await pool.query(
    'SELECT * FROM user_preferences WHERE user_id = $1',
    [userId]
  );

  if (preferenceResult.rows.length === 0) {
    return [];
  }

  const pref = preferenceResult.rows[0];
  const budget = Number(pref.budget) || 0;
  const gender = pref.gender || 'any';
  const maritalStatus = pref.marital_status || 'any';
  const roommates = Number(pref.roommates) || 0;
  const wants = pref.preference || 'any';

  const household = pref.household_type || 'any';
  const totalPeople =
    (Number(pref.male_adults) || 0) + (Number(pref.female_adults) || 0) + (Number(pref.children) || 0);

  const prefCity = pref.preferred_city || '';
  const prefArea = pref.preferred_area || '';
  const prefDistrict = pref.preferred_district || '';

  let locationClause = '';
  const locationParams: string[] = [];
  if (prefCity) {
    locationParams.push(prefCity);
    locationClause += ` AND p.location->>'city' = $${5 + locationParams.length}`;
  }
  if (prefArea) {
    locationParams.push(prefArea);
    locationClause += ` AND p.location->>'area' = $${5 + locationParams.length}`;
  }
  if (prefDistrict) {
    locationParams.push(prefDistrict);
    locationClause += ` AND p.location->>'district' = $${5 + locationParams.length}`;
  }

  const results: any[] = [];

  if (wants === 'room' || wants === 'any') {
    const roomRows = await pool.query(
      `SELECT p.*, r.rent_price AS rent_price, 'room' AS matched_type
       FROM properties p
       JOIN rooms r ON r.property_id = p.id
       WHERE ($1 = 0 OR r.rent_price <= $1)
         AND (r.expected_tenant->>'gender' = 'any' OR $2 = 'any' OR r.expected_tenant->>'gender' = $2)
         AND (r.expected_tenant->>'marital_status' = 'any' OR $3 = 'any' OR r.expected_tenant->>'marital_status' = $3)
         AND (COALESCE((r.expected_tenant->>'max_roommates')::int, 0) >= $4)
         AND (r.expected_tenant->>'household' = 'any' OR $5 = 'any' OR r.expected_tenant->>'household' = $5)
       ${locationClause}
       ORDER BY p.created_at DESC
       LIMIT 20`,
      [budget, gender, maritalStatus, roommates, household, ...locationParams]
    );
    results.push(...roomRows.rows);
  }

  if (wants === 'flat' || wants === 'any') {
    const flatRows = await pool.query(
      `SELECT p.*, f.rent_price AS rent_price, 'flat' AS matched_type
       FROM properties p
       JOIN flats f ON f.property_id = p.id
       WHERE ($1 = 0 OR f.rent_price <= $1)
         AND (f.tenant_expectations->>'type' = 'any' OR $2 = 'any' OR f.tenant_expectations->>'type' = $2)
         AND (f.tenant_expectations->>'marital_status' = 'any' OR $3 = 'any' OR f.tenant_expectations->>'marital_status' = $3)
         AND (COALESCE((f.tenant_expectations->>'max_flatmates')::int, 0) >= $4)
       ${locationClause}
       ORDER BY p.created_at DESC
       LIMIT 20`,
      [budget, household, maritalStatus, totalPeople, ...locationParams]
    );
    results.push(...flatRows.rows);
  }

  return withPicUrlsMany(results);
};
