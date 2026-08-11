import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as ChatController from '../controllers/chat.controller';

const router = Router();

router.use(authenticate);
router.get('/request/:requestId', ChatController.getChatByRequest);
router.get('/:id/messages', ChatController.getChatMessages);
router.patch('/:id/read', ChatController.markChatRead);

export default router;
