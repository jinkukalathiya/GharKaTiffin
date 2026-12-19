"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const kitchen_controller_1 = require("./kitchen.controller");
const router = (0, express_1.Router)();
router.get('/metadata', kitchen_controller_1.getDiscoveryMetadata);
router.get('/', kitchen_controller_1.getPublicKitchens);
router.get('/:slugOrId', kitchen_controller_1.getKitchenDetails);
exports.default = router;
