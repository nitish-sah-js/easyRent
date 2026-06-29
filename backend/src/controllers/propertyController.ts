import { Request, Response } from 'express';
import {
  createProperty,
  getPropertiesByOwner,
  getPropertyById,
  updateProperty,
  deleteProperty,
  searchProperties,
  getNearbyProperties,
  uploadPropertyImages,
} from '../services/propertyService';
import { createRoom, getRoomsByProperty, updateRoom, deleteRoom } from '../services/roomService';
import { createFlat, getFlatsByProperty, updateFlat, deleteFlat } from '../services/roomService';
import { getSignedDownloadUrl } from '../config/s3';
import { AuthRequest } from '../middleware/auth';

export const create = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.id;
    const {
      title,
      description,
      rent,
      latitude,
      longitude,
      address,
      area,
      city,
      district,
      location,
      pics,
      type,
      no_of_rooms,
      no_of_flats,
    } = req.body;
    const property = await createProperty({
      owner_id: ownerId,
      title,
      description,
      rent,
      latitude,
      longitude,
      address,
      area,
      city,
      district,
      location,
      pics,
      type,
      no_of_rooms,
      no_of_flats,
    });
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
    const id = req.params.id as string;
    const property = await getPropertyById(id);
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    let details = null;
    if (property.type === 'room') {
      details = await getRoomsByProperty(id);
    } else if (property.type === 'flat') {
      details = await getFlatsByProperty(id);
    }

    res.json({ property: { ...property, details } });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const update = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const property = await updateProperty(id, ownerId, req.body);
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
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const deleted = await deleteProperty(id, ownerId);
    if (!deleted) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
    res.json({ message: 'Property deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const uploadImages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { images } = req.body;
    if (!Array.isArray(images) || images.length === 0) {
      res.status(400).json({ error: 'No images provided' });
      return;
    }
    // `keys` are stored on the property; `urls` are signed previews for immediate display.
    const keys = await uploadPropertyImages(images);
    const urls = await Promise.all(keys.map((k) => getSignedDownloadUrl(k)));
    res.json({ keys, urls });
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

export const nearby = async (req: Request, res: Response): Promise<void> => {
  try {
    const { latitude, longitude, radius } = req.query;
    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: 'latitude and longitude are required' });
      return;
    }
    const lat = parseFloat(latitude as string);
    const lng = parseFloat(longitude as string);
    const rad = radius ? parseFloat(radius as string) : 5000;
    if (Number.isNaN(lat) || Number.isNaN(lng) || Number.isNaN(rad)) {
      res.status(400).json({ error: 'latitude, longitude, and radius must be numeric' });
      return;
    }
    const properties = await getNearbyProperties(lat, lng, rad);
    res.json({ properties });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const addRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.id;
    const room = await createRoom(req.body, ownerId);
    res.status(201).json({ message: 'Room created', room });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getRooms = async (req: Request, res: Response): Promise<void> => {
  try {
    const propertyId = req.params.propertyId as string;
    const rooms = await getRoomsByProperty(propertyId);
    res.json({ rooms });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateRoomById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const room = await updateRoom(id, ownerId, req.body);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({ message: 'Room updated', room });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteRoomById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const deleted = await deleteRoom(id, ownerId);
    if (!deleted) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({ message: 'Room deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const addFlat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.id;
    const flat = await createFlat(req.body, ownerId);
    res.status(201).json({ message: 'Flat created', flat });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getFlats = async (req: Request, res: Response): Promise<void> => {
  try {
    const propertyId = req.params.propertyId as string;
    const flats = await getFlatsByProperty(propertyId);
    res.json({ flats });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateFlatById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const flat = await updateFlat(id, ownerId, req.body);
    if (!flat) {
      res.status(404).json({ error: 'Flat not found' });
      return;
    }
    res.json({ message: 'Flat updated', flat });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteFlatById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const ownerId = req.user!.id;
    const deleted = await deleteFlat(id, ownerId);
    if (!deleted) {
      res.status(404).json({ error: 'Flat not found' });
      return;
    }
    res.json({ message: 'Flat deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};
