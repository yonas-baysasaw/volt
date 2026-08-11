import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as FavoriteController from '../controllers/favorite.controller';

const router = Router();

router.use(authenticate, requireRole('CUSTOMER'));
router.get('/', FavoriteController.listFavorites);
router.post('/', FavoriteController.addFavorite);
router.delete('/:mechanicId', FavoriteController.removeFavorite);

export default router;
