import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as RequestController from '../controllers/request.controller';
import * as ReviewController from '../controllers/review.controller';

const router = Router();

router.post('/', authenticate, requireRole('CUSTOMER'), RequestController.createRequest);
router.get('/mine', authenticate, requireRole('CUSTOMER'), RequestController.listMyRequests);
router.get('/:id', authenticate, RequestController.getRequest);
router.post('/:id/cancel', authenticate, requireRole('CUSTOMER'), RequestController.cancelRequest);
router.post('/:id/review', authenticate, requireRole('CUSTOMER'), ReviewController.submitReview);

export default router;
