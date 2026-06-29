import { pool } from './database';

export const initDatabase = async (): Promise<void> => {
  const createPostgisExtension = `
    CREATE EXTENSION IF NOT EXISTS postgis;
  `;

  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'tenant')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createPropertiesTable = `
    CREATE TABLE IF NOT EXISTS properties (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) DEFAULT '',
      description TEXT DEFAULT '',
      rent DECIMAL(10, 2) DEFAULT 0,
      address TEXT DEFAULT '',
      area VARCHAR(100) DEFAULT '',
      city VARCHAR(100) DEFAULT '',
      district VARCHAR(100) DEFAULT '',
      location_point GEOGRAPHY(Point, 4326),
      location JSONB NOT NULL,
      pics TEXT[] DEFAULT '{}',
      type VARCHAR(20) NOT NULL CHECK (type IN ('room', 'flat')),
      no_of_rooms INTEGER DEFAULT 0,
      no_of_flats INTEGER DEFAULT 0,
      room_desc_id UUID,
      flat_desc_id UUID,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const migrateProperties = `
    ALTER TABLE properties
      ADD COLUMN IF NOT EXISTS title VARCHAR(255) DEFAULT '',
      ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
      ADD COLUMN IF NOT EXISTS rent DECIMAL(10, 2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '',
      ADD COLUMN IF NOT EXISTS area VARCHAR(100) DEFAULT '',
      ADD COLUMN IF NOT EXISTS city VARCHAR(100) DEFAULT '',
      ADD COLUMN IF NOT EXISTS district VARCHAR(100) DEFAULT '',
      ADD COLUMN IF NOT EXISTS location_point GEOGRAPHY(Point, 4326);
  `;

  const createPropertyLocationIndex = `
    CREATE INDEX IF NOT EXISTS idx_properties_location_point
      ON properties USING GIST (location_point);
  `;

  const createRoomsTable = `
    CREATE TABLE IF NOT EXISTS rooms (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      size VARCHAR(50) NOT NULL,
      rent_price DECIMAL(10, 2) NOT NULL,
      expected_tenant JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createFlatsTable = `
    CREATE TABLE IF NOT EXISTS flats (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      rent_price DECIMAL(10, 2) NOT NULL,
      no_of_rooms INTEGER NOT NULL,
      bathrooms INTEGER DEFAULT 1,
      kitchens INTEGER DEFAULT 1,
      tenant_expectations JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createUserPreferencesTable = `
    CREATE TABLE IF NOT EXISTS user_preferences (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      gender VARCHAR(20) DEFAULT 'any',
      household_type VARCHAR(20) DEFAULT 'any',
      marital_status VARCHAR(20) DEFAULT 'any',
      roommates INTEGER DEFAULT 0,
      budget DECIMAL(10, 2) DEFAULT 0,
      preference VARCHAR(20) DEFAULT 'any',
      male_adults INTEGER DEFAULT 0,
      female_adults INTEGER DEFAULT 0,
      children INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id)
    );
  `;

  // Migrate existing databases that predate the role-specific preference fields.
  const migrateUserPreferences = `
    ALTER TABLE user_preferences
      ADD COLUMN IF NOT EXISTS household_type VARCHAR(20) DEFAULT 'any',
      ADD COLUMN IF NOT EXISTS male_adults INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS female_adults INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS children INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS preferred_district VARCHAR(100) DEFAULT '',
      ADD COLUMN IF NOT EXISTS preferred_city VARCHAR(100) DEFAULT '',
      ADD COLUMN IF NOT EXISTS preferred_area VARCHAR(100) DEFAULT '';
  `;

  const createRentalRequestsTable = `
    CREATE TABLE IF NOT EXISTS rental_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      tenant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'meeting_scheduled')),
      payment_completed BOOLEAN DEFAULT FALSE,
      meeting_time TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createNotificationsTable = `
    CREATE TABLE IF NOT EXISTS notifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  try {
    await pool.query(createPostgisExtension);
    await pool.query(createUsersTable);
    await pool.query(createPropertiesTable);
    await pool.query(migrateProperties);
    await pool.query(createPropertyLocationIndex);
    await pool.query(createRoomsTable);
    await pool.query(createFlatsTable);
    await pool.query(createUserPreferencesTable);
    await pool.query(migrateUserPreferences);
    await pool.query(createRentalRequestsTable);
    await pool.query(createNotificationsTable);
    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing database tables:', error);
    throw error;
  }
};
