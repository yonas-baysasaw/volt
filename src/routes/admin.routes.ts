import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as AdminController from '../controllers/admin.controller';
import * as PromoController from '../controllers/promo.controller';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/dashboard', AdminController.getDashboardSummary);
router.get('/reports/requests.csv', AdminController.exportRequestsCsv);
router.get('/reports/payments.csv', AdminController.exportPaymentsCsv);

router.get('/requests/searching', AdminController.listSearchingRequests);
router.get('/requests/:id/nearby-mechanics', AdminController.findNearbyMechanics);
router.post('/requests/:id/assign', AdminController.assignMechanic);

router.get('/mechanics/pending', AdminController.listPendingMechanics);
router.post('/mechanics/:id/review', AdminController.reviewMechanicApplication);

router.get('/promo-codes', PromoController.listPromoCodes);
router.post('/promo-codes', PromoController.createPromoCode);
router.patch('/promo-codes/:id/toggle', PromoController.togglePromoCode);

export default router;
