import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import * as employeeController from '../controllers/employee_controller';

// Only the URLs, who may use them (middleware), and which controller handles them.
// The request/response code is in controllers/employee_controller.ts, the SQL in services/employee_service.ts

const router = Router();

router.get('/', authenticate, authorize('employees:read'), employeeController.getAll);           // GET    /api/employees?page=&limit=&search=&sort=&order=
router.get('/:id', authenticate, authorize('employees:read'), employeeController.getOne);        // GET    /api/employees/:id
router.post('/', authenticate, authorize('employees:create'), employeeController.create);        // POST   /api/employees
router.put('/:id', authenticate, authorize('employees:update'), employeeController.update);      // PUT    /api/employees/:id
router.delete('/:id', authenticate, authorize('employees:delete'), employeeController.remove);   // DELETE /api/employees/:id

export default router;
