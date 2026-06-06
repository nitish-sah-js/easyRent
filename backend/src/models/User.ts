export enum UserRole {
  OWNER = 'owner',
  TENANT = 'tenant',
}

export interface User {
  id: string;
  email: string;
  name: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface UserCreateInput {
  email: string;
  name: string;
  password: string;
  role: UserRole;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface UserPreference {
  id: string;
  user_id: string;
  gender: 'male' | 'female' | 'any';
  marital_status: 'bachelor' | 'married' | 'any';
  roommates: number;
  budget: number;
  preference: 'room' | 'flat' | 'any';
}