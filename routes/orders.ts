import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import * as orderController from '../controllers/order_controller';

// Only the URLs, who may use them (middleware), and which controller handles them.
// The request/response code is in controllers/order_controller.ts, the SQL in services/order_service.ts

const router = Router();

router.get('/', authenticate, authorize('orders:read'), orderController.getAll);           // GET    /api/orders?page=&limit=&search=&sort=&order=
router.get('/:id', authenticate, authorize('orders:read'), orderController.getOne);        // GET    /api/orders/:id
router.post('/', authenticate, authorize('orders:create'), orderController.create);        // POST   /api/orders
router.put('/:id', authenticate, authorize('orders:update'), orderController.update);      // PUT    /api/orders/:id
router.delete('/:id', authenticate, authorize('orders:delete'), orderController.remove);   // DELETE /api/orders/:id

export default router;
