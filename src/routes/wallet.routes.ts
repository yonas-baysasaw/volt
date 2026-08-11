import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as WalletController from '../controllers/wallet.controller';
import * as PaymentController from '../controllers/payment.controller';

const router = Router();

router.get('/me', authenticate, WalletController.getMyWallet);
router.get('/coin-packages', WalletController.listCoinPackages);
router.post('/coin-packages/purchase', authenticate, WalletController.initiateCoinPurchase);

// Provider webhooks (no user auth — verify provider signature in production)
router.post('/webhook/payment', PaymentController.paymentWebhook);

export default router;
