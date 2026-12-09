import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import * as customerController from '../controllers/customer_controller';

// Only the URLs, who may use them (middleware), and which controller handles them.
// The request/response code is in controllers/customer_controller.ts, the SQL in services/customer_service.ts

const router = Router();

router.get('/', authenticate, authorize('customers:read'), customerController.getAll);           // GET    /api/customers?page=&limit=&search=&sort=&order=
router.get('/:id', authenticate, authorize('customers:read'), customerController.getOne);        // GET    /api/customers/:id
router.post('/', authenticate, authorize('customers:create'), customerController.create);        // POST   /api/customers
router.put('/:id', authenticate, authorize('customers:update'), customerController.update);      // PUT    /api/customers/:id
router.delete('/:id', authenticate, authorize('customers:delete'), customerController.remove);   // DELETE /api/customers/:id

export default router;
