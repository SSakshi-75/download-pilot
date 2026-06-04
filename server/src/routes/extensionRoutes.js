import express from 'express';
import { captureLink } from '../controller/extensionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// POST /api/extension/capture-link
router.post('/capture-link', protect, captureLink);

export default router;
