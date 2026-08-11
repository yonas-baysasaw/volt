import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as PromoController from '../controllers/promo.controller';

const router = Router();

router.use(authenticate);
router.get('/validate/:code', PromoController.validatePromoCode);
router.post('/redeem', PromoController.redeemPromoCode);

export default router;
