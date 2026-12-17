import express from 'express';
import authMiddleware from '../../middleware/authMiddleware.js';
import requireAdmin from '../../middleware/requireAdmin.js';
import { getAllNotableAchievements, createNotableAchievement, updateNotableAchievement, deleteNotableAchievement } from './controller.js';

const router = express.Router();

router.get('/notable-achievements-full', authMiddleware, getAllNotableAchievements);
router.post('/notable-achievements', authMiddleware, requireAdmin, createNotableAchievement);
router.put('/notable-achievements/:index_number', authMiddleware, requireAdmin, updateNotableAchievement);
router.delete('/notable-achievements/:index_number', authMiddleware, requireAdmin, deleteNotableAchievement);

export default router;
