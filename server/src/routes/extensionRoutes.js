import express from 'express';
import { captureLink } from '../controller/extensionController.js';

const router = express.Router();

// POST /api/extension/capture-link
router.post('/capture-link', captureLink);

export default router;
