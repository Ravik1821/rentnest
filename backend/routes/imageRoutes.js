import express from 'express';
import { serveImage } from '../controllers/imageController.js';

const router = express.Router();

router.get('/:imageId', serveImage);

export default router;
