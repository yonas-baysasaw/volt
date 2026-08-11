import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as NotificationController from '../controllers/notification.controller';

const router = Router();

router.use(authenticate);
router.get('/', NotificationController.listMyNotifications);
router.patch('/:id/read', NotificationController.markNotificationRead);
router.patch('/read-all', NotificationController.markAllNotificationsRead);
router.post('/device', NotificationController.registerDevice);
router.delete('/device', NotificationController.unregisterDevice);

export default router;
