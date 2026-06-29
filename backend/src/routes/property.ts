import { Router } from 'express';
import {
  create,
  getOwnerProperties,
  getProperty,
  update,
  remove,
  search,
  nearby,
  uploadImages,
  addRoom,
  getRooms,
  updateRoomById,
  deleteRoomById,
  addFlat,
  getFlats,
  updateFlatById,
  deleteFlatById,
} from '../controllers/propertyController';
import {
  authMiddleware,
  ownerOnly,
  propertyValidation,
  propertyUpdateValidation,
  roomValidation,
  roomUpdateValidation,
  flatValidation,
  flatUpdateValidation,
  validate,
} from '../middleware';

const router = Router();

router.get('/search', search);
router.get('/nearby', authMiddleware, nearby);
router.get('/:id', getProperty);

router.post('/', authMiddleware, ownerOnly, propertyValidation, validate, create);
router.post('/upload', authMiddleware, ownerOnly, uploadImages);
router.get('/owner/list', authMiddleware, ownerOnly, getOwnerProperties);
router.put('/:id', authMiddleware, ownerOnly, propertyUpdateValidation, validate, update);
router.delete('/:id', authMiddleware, ownerOnly, remove);

router.post('/rooms', authMiddleware, ownerOnly, roomValidation, validate, addRoom);
router.get('/rooms/:propertyId', authMiddleware, getRooms);
router.put('/rooms/:id', authMiddleware, ownerOnly, roomUpdateValidation, validate, updateRoomById);
router.delete('/rooms/:id', authMiddleware, ownerOnly, deleteRoomById);

router.post('/flats', authMiddleware, ownerOnly, flatValidation, validate, addFlat);
router.get('/flats/:propertyId', authMiddleware, getFlats);
router.put('/flats/:id', authMiddleware, ownerOnly, flatUpdateValidation, validate, updateFlatById);
router.delete('/flats/:id', authMiddleware, ownerOnly, deleteFlatById);

export default router;
