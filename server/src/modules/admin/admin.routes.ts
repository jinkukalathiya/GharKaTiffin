import { Router } from 'express';
import {
    getAdminDashboard,
    getAdminKitchens,
    verifyKitchen,
    getAdminUsers,
    toggleUserStatus,
    getServiceZones,
    createServiceZone,
    updateServiceZonePins,
} from './admin.controller';
import { protect, authorize } from '../../middlewares/auth.middleware';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/kitchens', getAdminKitchens);
router.patch('/kitchens/:id/verify', verifyKitchen);
router.get('/users', getAdminUsers);
router.patch('/users/:id/toggle-status', toggleUserStatus);
router.get('/zones', getServiceZones);
router.post('/zones', createServiceZone);
router.patch('/zones/:id/pin-codes', updateServiceZonePins);

export default router;
