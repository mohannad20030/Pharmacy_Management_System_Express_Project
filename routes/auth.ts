import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import * as authController from '../controllers/auth_controller';

// Only the URLs, who may use them (middleware), and which controller handles them

const router = Router();

router.post('/register', authController.register);           // POST /api/auth/register
router.post('/login', authController.login);                 // POST /api/auth/login    (sets the session and refresh cookies)
router.post('/refresh', authController.refresh);             // POST /api/auth/refresh  (new cookies, using the refresh cookie)
router.get('/me', authenticate, authController.me);          // GET  /api/auth/me       (must be logged in)
router.post('/logout', authController.logout);               // POST /api/auth/logout

export default router;
