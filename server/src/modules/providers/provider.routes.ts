import { Router } from 'express';
import {
    getMyKitchen,
    upsertMyKitchen,
    createMealPlan,
    toggleMealPlan,
    updatePlanMenu,
    generateDailyPrepBatch,
    getDailyPrepSheet,
    updateOrderStatus,
    getProviderEarnings
} from './provider.controller';
import { protect, authorize } from '../../middlewares/auth.middleware';


const router = Router();

router.use(protect, authorize('provider'));

router.get('/kitchen', getMyKitchen);
router.post('/kitchen', upsertMyKitchen);
router.put('/kitchen', upsertMyKitchen);
router.post('/plans', createMealPlan);
router.patch('/plans/:planId/toggle', toggleMealPlan);
router.put('/plans/:planId/menu', updatePlanMenu);
router.get('/daily-prep', getDailyPrepSheet);
router.post('/daily-prep/generate', generateDailyPrepBatch);
router.patch('/orders/:orderId/status', updateOrderStatus);
router.get('/earnings', getProviderEarnings);

export default router;