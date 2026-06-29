export type UserRole = 'owner' | 'tenant';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface PropertyLocation {
  landmark: string;
  area: string;
  city: string;
  district: string;
}

export interface Property {
  id: string;
  owner_id: string;
  title?: string;
  description?: string | Room[] | Flat[];
  rent?: number;
  address?: string;
  area?: string;
  city?: string;
  district?: string;
  latitude?: number;
  longitude?: number;
  location: PropertyLocation;
  pics: string[];
  type: 'room' | 'flat';
  no_of_rooms: number;
  no_of_flats: number;
  room_desc_id?: string;
  flat_desc_id?: string;
  details?: Room[] | Flat[];
  // Signed, time-limited URLs for `pics` (which stores object keys), added by the API on read.
  pic_urls?: string[];
// Lowest matching room/flat rent, returned by the search endpoint
  rent_price?: number;
  // Distance in meters from a queried landmark (returned by /properties/nearby)
  distance?: number;
}

export interface Room {
  id: string;
  property_id: string;
  size?: string;
  rent_price: number;
  expected_tenant: {
    gender: 'male' | 'female' | 'any';
    household: 'individual' | 'family' | 'any';
    marital_status: 'bachelor' | 'married' | 'any';
    max_roommates: number;
  };
}

export interface Flat {
  id: string;
  property_id: string;
  rent_price: number;
  no_of_rooms: number;
  bathrooms?: number;
  kitchens?: number;
  tenant_expectations: {
    type: 'individual' | 'family' | 'any';
    marital_status: 'bachelor' | 'married' | 'any';
    max_flatmates: number;
  };
}

export interface RentalRequest {
  id: string;
  property_id: string;
  tenant_id: string;
  status: 'pending' | 'approved' | 'rejected' | 'meeting_scheduled';
  payment_completed: boolean;
  meeting_time?: string;
  // Fields joined in by the API (owner/tenant request listings)
  tenant_name?: string;
  tenant_email?: string;
  location?: PropertyLocation;
  type?: 'room' | 'flat';
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface UserPreference {
  gender: 'male' | 'female' | 'any';
  household_type: 'individual' | 'family' | 'any';
  marital_status: 'bachelor' | 'married' | 'any';
  roommates: number;
  budget: number;
  preference: 'room' | 'flat' | 'any';
  male_adults: number;
  female_adults: number;
  children: number;
}

export interface PropertyFilters {
  city?: string;
  area?: string;
  type?: 'room' | 'flat';
  minRent?: number;
  maxRent?: number;
  minRooms?: number;
  maxRoommates?: number;
  gender?: string;
  maritalStatus?: string;
  occupation?: string;
}

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type RootStackParamList = {
  OwnerMain: undefined;
  TenantMain: undefined;
  AddProperty: undefined;
  EditProperty: { property: Property };
  PropertyDetail: { id: string };
  ScheduleMeeting: { request: RentalRequest };
  NearbySearch: undefined;
};
