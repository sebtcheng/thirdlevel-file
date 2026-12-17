import express from 'express';
import multer from 'multer';
import authMiddleware from '../../middleware/authMiddleware.js';
import {
  getByEmail,
  getCareerPath,
  getProfile,
  initializeProfile,
  submitApplication,
  updateProfile,
  uploadDocument,
  getNotableAchievements
} from './profile.js';
import { requireOwnEmail, requireProfileAccess } from './profileAccess.js';
import { getVacancies, getPositions, getTloPositions, getMasterlistPositions } from './applications.js';

const router = express.Router();
const memoryUpload = multer({ storage: multer.memoryStorage() });

router.post('/initialize', authMiddleware, requireOwnEmail(req => req.body?.email), initializeProfile);
router.get('/by-email', authMiddleware, requireOwnEmail(req => req.query.email), getByEmail);
router.post('/:TLOid/upload/:docType', authMiddleware, requireProfileAccess, memoryUpload.single('file'), uploadDocument);
router.get('/:TLOid/profile', authMiddleware, requireProfileAccess, getProfile);
router.put('/:TLOid/profile', authMiddleware, requireProfileAccess, updateProfile);
router.get('/submit-application', authMiddleware, submitApplication);
router.post('/submit-application', authMiddleware, submitApplication);
router.get('/vacancies', authMiddleware, getVacancies);
router.get('/positions', authMiddleware, getPositions);
router.get('/tlo-positions', authMiddleware, getTloPositions);
router.get('/masterlist-positions', authMiddleware, getMasterlistPositions);
router.get('/notable-achievements', authMiddleware, getNotableAchievements);
router.get('/:TLOid/career-path', authMiddleware, requireProfileAccess, getCareerPath);

export default router;
