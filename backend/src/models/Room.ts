export interface ExpectedTenant {
  gender: 'male' | 'female' | 'any';
  household: 'individual' | 'family' | 'any';
  marital_status: 'bachelor' | 'married' | 'any';
  max_roommates: number;
}

export interface Room {
  id: string;
  property_id: string;
  size?: string;
  rent_price: number;
  expected_tenant: ExpectedTenant;
  created_at: Date;
  updated_at: Date;
}

export interface RoomCreateInput {
  property_id: string;
  size?: string;
  rent_price: number;
  expected_tenant: ExpectedTenant;
}
