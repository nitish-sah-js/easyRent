import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { config } from '../config';
import { UserCreateInput, UserRole } from '../models';

export const register = async (input: UserCreateInput) => {
  const { email, name, password, role } = input;

  const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    throw new Error('User with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    'INSERT INTO users (email, name, password, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
    [email, name, hashedPassword, role]
  );

  return result.rows[0];
};

export const login = async (email: string, password: string) => {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

  if (result.rows.length === 0) {
    throw new Error('Invalid credentials');
  }

  const user = result.rows[0];
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn } as jwt.SignOptions
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
};

export const getUserById = async (id: string) => {
  const result = await pool.query(
    'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    throw new Error('User not found');
  }

  return result.rows[0];
};

export const updateUserPreference = async (
  userId: string,
  preferences: {
    gender?: string;
    household_type?: string;
    marital_status?: string;
    roommates?: number;
    budget?: number;
    preference?: string;
    male_adults?: number;
    female_adults?: number;
    children?: number;
    preferred_district?: string;
    preferred_city?: string;
    preferred_area?: string;
  }
) => {
  const result = await pool.query(
    `INSERT INTO user_preferences
       (user_id, gender, household_type, marital_status, roommates, budget, preference, male_adults, female_adults, children, preferred_district, preferred_city, preferred_area)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT (user_id) DO UPDATE SET
       gender = COALESCE($2, user_preferences.gender),
       household_type = COALESCE($3, user_preferences.household_type),
       marital_status = COALESCE($4, user_preferences.marital_status),
       roommates = COALESCE($5, user_preferences.roommates),
       budget = COALESCE($6, user_preferences.budget),
       preference = COALESCE($7, user_preferences.preference),
       male_adults = COALESCE($8, user_preferences.male_adults),
       female_adults = COALESCE($9, user_preferences.female_adults),
       children = COALESCE($10, user_preferences.children),
       preferred_district = COALESCE($11, user_preferences.preferred_district),
       preferred_city = COALESCE($12, user_preferences.preferred_city),
       preferred_area = COALESCE($13, user_preferences.preferred_area),
       updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [
      userId,
      preferences.gender,
      preferences.household_type,
      preferences.marital_status,
      preferences.roommates,
      preferences.budget,
      preferences.preference,
      preferences.male_adults,
      preferences.female_adults,
      preferences.children,
      preferences.preferred_district,
      preferences.preferred_city,
      preferences.preferred_area,
    ]
  );

  return result.rows[0];
};

export const getUserPreference = async (userId: string) => {
  const result = await pool.query('SELECT * FROM user_preferences WHERE user_id = $1', [userId]);
  return result.rows[0] || null;
};