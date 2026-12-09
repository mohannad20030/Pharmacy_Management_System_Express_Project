import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize, authorizeUserAccess } from '../middleware/authorize';
import * as userController from '../controllers/user_controller';

// Only the URLs, who may use them (middleware), and which controller handles them

const router = Router();

router.get('/', authenticate, authorize('users:read'), userController.getAll);     // GET /api/users  (ADMIN only)
router.get('/:id', authenticate, authorizeUserAccess, userController.getOne);      // GET /api/users/:id  (the owner, or ADMIN)

export default router;
