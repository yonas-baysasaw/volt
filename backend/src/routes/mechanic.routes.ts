import { Router } from 'express';
import { authenticate, requireRole, requireApprovedMechanic } from '../middleware/auth';
import * as MechanicController from '../controllers/mechanic.controller';
import * as ReviewController from '../controllers/review.controller';

const router = Router();

// Public: any authenticated user (customer or mechanic) can view a mechanic's reviews
router.get('/:mechanicId/reviews', authenticate, ReviewController.listMechanicReviews);

// Everything below is mechanic-only
router.use(authenticate, requireRole('MECHANIC'));

router.get('/offers', MechanicController.listMyOffers);
router.get('/jobs', MechanicController.listMyJobs);
router.post('/jobs/:id/accept', requireApprovedMechanic, MechanicController.acceptJob);
router.post('/jobs/:id/reject', requireApprovedMechanic, MechanicController.rejectJob);
router.patch('/jobs/:id/status', requireApprovedMechanic, MechanicController.updateJobStatus);
router.post('/jobs/:id/complete', requireApprovedMechanic, MechanicController.completeJobWithOtp);
router.post('/jobs/:id/inspection-report', requireApprovedMechanic, MechanicController.submitInspectionReport);
router.patch('/availability', requireApprovedMechanic, MechanicController.setAvailability);
router.patch('/location', requireApprovedMechanic, MechanicController.updateLocation);

export default router;
