import { Router } from 'express';
import {
    createSubscriptionOrder,
    verifySubscriptionPayment,
    handleRazorpayWebhook,
} from './payment.controller';
import { protect, authorize } from '../../middlewares/auth.middleware';

const router = Router();

router.post('/webhook', handleRazorpayWebhook);
router.post('/create-order', protect, authorize('user'), createSubscriptionOrder);
router.post('/verify', protect, authorize('user'), verifySubscriptionPayment);

export default router;