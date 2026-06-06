export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'meeting_scheduled';

export interface RentalRequest {
  id: string;
  property_id: string;
  tenant_id: string;
  status: RequestStatus;
  payment_completed: boolean;
  meeting_time: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface RentalRequestCreateInput {
  property_id: string;
  tenant_id: string;
}