import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import * as categoryController from '../controllers/category_controller';

// Only the URLs, who may use them (middleware), and which controller handles them.
// The request/response code is in controllers/category_controller.ts, the SQL in services/category_service.ts

const router = Router();

router.get('/', authenticate, authorize('categories:read'), categoryController.getAll);           // GET    /api/categories?page=&limit=&search=&sort=&order=
router.get('/:id', authenticate, authorize('categories:read'), categoryController.getOne);        // GET    /api/categories/:id
router.post('/', authenticate, authorize('categories:create'), categoryController.create);        // POST   /api/categories
router.put('/:id', authenticate, authorize('categories:update'), categoryController.update);      // PUT    /api/categories/:id
router.delete('/:id', authenticate, authorize('categories:delete'), categoryController.remove);   // DELETE /api/categories/:id

export default router;
