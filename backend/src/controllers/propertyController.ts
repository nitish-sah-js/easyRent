import { Request, Response } from 'express';
import {
  createProperty,
  getPropertiesByOwner,
  getPropertyById,
  updateProperty,
  deleteProperty,
  searchProperties,
} from '../services/propertyService';
import { createRoom, getRoomsByProperty, updateRoom, deleteRoom } from '../services/roomService';
import { createFlat, getFlatsByProperty, updateFlat, deleteFlat } from '../services/roomService';
import { AuthRequest } from '../middleware/auth';

export const create = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.id;
    const { location, pics, type, no_of_rooms, no_of_flats } = req.body;
    const property = await createProperty({ owner_id: ownerId, location, pics, type, no_of_rooms, no_of_flats });
    res.status(201).json({ message: 'Property created', property });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getOwnerProperties = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.id;
    const properties = await getPropertiesByOwner(ownerId);
    res.json({ properties });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getProperty = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const property = await getPropertyById(id);
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    let description = null;
    if (property.type === 'room' && property.room_desc_id) {
      const rooms = await getRoomsByProperty(id);
      description = rooms;
    } else if (property.type === 'flat' && property.flat_desc_id) {
      const flats = await getFlatsByProperty(id);
      description = flats;
    }

    res.json({ property: { ...property, description } });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const update = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const property = await updateProperty(id, req.body);
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
    res.json({ message: 'Property updated', property });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const remove = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await deleteProperty(id);
    res.json({ message: 'Property deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const search = async (req: Request, res: Response): Promise<void> => {
  try {
    const { city, area, type, minRent, maxRent, minRooms, maxRoommates, gender, maritalStatus, occupation } = req.query;
    const properties = await searchProperties({
      city: city as string,
      area: area as string,
      type: type as 'room' | 'flat',
      minRent: minRent ? parseFloat(minRent as string) : undefined,
      maxRent: maxRent ? parseFloat(maxRent as string) : undefined,
      minRooms: minRooms ? parseInt(minRooms as string) : undefined,
      maxRoommates: maxRoommates ? parseInt(maxRoommates as string) : undefined,
      gender: gender as string,
      maritalStatus: maritalStatus as string,
      occupation: occupation as string,
    });
    res.json({ properties });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const addRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const room = await createRoom(req.body);
    res.status(201).json({ message: 'Room created', room });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getRooms = async (req: Request, res: Response): Promise<void> => {
  try {
    const { propertyId } = req.params;
    const rooms = await getRoomsByProperty(propertyId);
    res.json({ rooms });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateRoomById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const room = await updateRoom(id, req.body);
    res.json({ message: 'Room updated', room });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteRoomById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await deleteRoom(id);
    res.json({ message: 'Room deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const addFlat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const flat = await createFlat(req.body);
    res.status(201).json({ message: 'Flat created', flat });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getFlats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { propertyId } = req.params;
    const flats = await getFlatsByProperty(propertyId);
    res.json({ flats });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateFlatById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const flat = await updateFlat(id, req.body);
    res.json({ message: 'Flat updated', flat });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteFlatById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await deleteFlat(id);
    res.json({ message: 'Flat deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};