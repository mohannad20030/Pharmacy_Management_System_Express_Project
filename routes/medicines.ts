import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import * as medicineController from '../controllers/medicine_controller';

// Only the URLs, who may use them (middleware), and which controller handles them.
// The request/response code is in controllers/medicine_controller.ts, the SQL in services/medicine_service.ts

const router = Router();

router.get('/', authenticate, authorize('medicines:read'), medicineController.getAll);           // GET    /api/medicines?page=&limit=&search=&sort=&order=
router.get('/:id', authenticate, authorize('medicines:read'), medicineController.getOne);        // GET    /api/medicines/:id
router.post('/', authenticate, authorize('medicines:create'), medicineController.create);        // POST   /api/medicines
router.put('/:id', authenticate, authorize('medicines:update'), medicineController.update);      // PUT    /api/medicines/:id
router.delete('/:id', authenticate, authorize('medicines:delete'), medicineController.remove);   // DELETE /api/medicines/:id

export default router;
