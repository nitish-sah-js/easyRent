import { Response } from 'express';
import { createRequest, getRequestsByOwner, getRequestsByTenant, updateRequestStatus, markPaymentCompleted } from '../services/requestService';
import { AuthRequest } from '../middleware/auth';

export const create = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tenantId = req.user!.id;
    const { property_id } = req.body;
    const request = await createRequest({ property_id, tenant_id: tenantId });
    res.status(201).json({ message: 'Request created', request });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getOwnerRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.id;
    const requests = await getRequestsByOwner(ownerId);
    res.json({ requests });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getTenantRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tenantId = req.user!.id;
    const requests = await getRequestsByTenant(tenantId);
    res.json({ requests });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const { status, meeting_time } = req.body;
    const request = await updateRequestStatus(id, ownerId, status, meeting_time ? new Date(meeting_time) : undefined);
    if (!request) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }
    res.json({ message: 'Request status updated', request });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const completePayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const tenantId = req.user!.id;
    const request = await markPaymentCompleted(id, tenantId);
    if (!request) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }
    res.json({ message: 'Payment completed', request });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};