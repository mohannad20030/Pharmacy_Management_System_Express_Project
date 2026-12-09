import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import * as supplierController from '../controllers/supplier_controller';

// Only the URLs, who may use them (middleware), and which controller handles them.
// The request/response code is in controllers/supplier_controller.ts, the SQL in services/supplier_service.ts

const router = Router();

router.get('/', authenticate, authorize('suppliers:read'), supplierController.getAll);           // GET    /api/suppliers?page=&limit=&search=&sort=&order=
router.get('/:id', authenticate, authorize('suppliers:read'), supplierController.getOne);        // GET    /api/suppliers/:id
router.post('/', authenticate, authorize('suppliers:create'), supplierController.create);        // POST   /api/suppliers
router.put('/:id', authenticate, authorize('suppliers:update'), supplierController.update);      // PUT    /api/suppliers/:id
router.delete('/:id', authenticate, authorize('suppliers:delete'), supplierController.remove);   // DELETE /api/suppliers/:id

export default router;
