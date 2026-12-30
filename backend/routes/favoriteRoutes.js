import express from 'express';
import {
  addFavorite,
  removeFavorite,
  getFavorites
} from '../controllers/favoriteController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/add', authenticate, addFavorite);
router.post('/remove', authenticate, removeFavorite);
router.get('/user/:userId', authenticate, getFavorites);

export default router;
