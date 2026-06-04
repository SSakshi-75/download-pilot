import express from 'express';
import { 
  createDownload, 
  getDownloads,
  pauseDownload,
  resumeDownload,
  cancelDownload,
  clearHistory,
  deleteDownload,
  openDownloadFolder
} from '../controller/downloadController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protect all download routes with auth middleware
router.use(protect);

// POST /api/download - Create a new download record
router.post('/', createDownload);

// GET /api/download - Retrieve all downloads for the authenticated user
router.get('/', getDownloads);

// POST /api/download/pause/:id - Pause an active download
router.post('/pause/:id', pauseDownload);

// POST /api/download/resume/:id - Resume a paused download
router.post('/resume/:id', resumeDownload);

// POST /api/download/cancel/:id - Cancel an active download
router.post('/cancel/:id', cancelDownload);

// DELETE /api/download/clear - Clear user's download history
router.delete('/clear', clearHistory);

// DELETE /api/download/:id - Delete a single download completely
router.delete('/:id', deleteDownload);

// POST /api/download/open-folder/:id - Open download folder in file explorer
router.post('/open-folder/:id', openDownloadFolder);

export default router;
