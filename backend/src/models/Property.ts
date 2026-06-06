export type PropertyType = 'room' | 'flat';

export interface PropertyLocation {
  landmark: string;
  area: string;
  city: string;
  district: string;
}

export interface Property {
  id: string;
  owner_id: string;
  location: PropertyLocation;
  pics: string[];
  type: PropertyType;
  no_of_rooms: number;
  no_of_flats: number;
  room_desc_id: string | null;
  flat_desc_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PropertyCreateInput {
  owner_id: string;
  location: PropertyLocation;
  pics: string[];
  type: PropertyType;
  no_of_rooms: number;
  no_of_flats: number;
}