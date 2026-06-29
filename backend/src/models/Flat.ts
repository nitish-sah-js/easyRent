export interface TenantExpectations {
  type: 'individual' | 'family' | 'any';
  marital_status: 'bachelor' | 'married' | 'any';
  max_flatmates: number;
}

export interface Flat {
  id: string;
  property_id: string;
  rent_price: number;
  no_of_rooms: number;
  bathrooms?: number;
  kitchens?: number;
  tenant_expectations: TenantExpectations;
  created_at: Date;
  updated_at: Date;
}

export interface FlatCreateInput {
  property_id: string;
  rent_price: number;
  no_of_rooms: number;
  bathrooms?: number;
  kitchens?: number;
  tenant_expectations: TenantExpectations;
}
