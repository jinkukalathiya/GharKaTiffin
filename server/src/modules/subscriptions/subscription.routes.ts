import { Router } from 'express';
import {
    getMySubscriptions,
    getSubscriptionById,
    pauseOrSkipSubscription,
    updateSubscriptionPreferences,
    getMyDeliveries,
    createSupportTicket, getMyTickets
} from './subscription.controller';
import { protect, authorize } from '../../middlewares/auth.middleware';

const router = Router();

router.use(protect, authorize('user'));

router.get('/my-plans', getMySubscriptions);
router.get('/:id', getSubscriptionById);
router.patch('/:id/pause', pauseOrSkipSubscription);
router.patch('/:id/customize', updateSubscriptionPreferences);
router.get('/my-deliveries', getMyDeliveries);
router.get('/tickets', getMyTickets);
router.post('/tickets', createSupportTicket);

export default router;