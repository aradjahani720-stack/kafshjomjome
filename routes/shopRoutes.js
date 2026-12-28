/**
 * Shop Routes
 * Endpoints for authenticated shop functionality
 */

import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createShopRouter({ controller }) {
  const router = Router();

  // Orders endpoints (mounted at /api/orders)
  router.post('/', asyncHandler(controller.createOrder));
  router.get('/', asyncHandler(controller.getOrders));
  router.get('/:id', asyncHandler(controller.getOrder));

  return router;
}
