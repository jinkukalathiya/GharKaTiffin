import { Router } from 'express';
import {
    getPublicKitchens,
    getKitchenDetails,
    getDiscoveryMetadata,
} from './kitchen.controller';

const router = Router();

router.get('/metadata', getDiscoveryMetadata);
router.get('/', getPublicKitchens);
router.get('/:slugOrId', getKitchenDetails);

export default router;