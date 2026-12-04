import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { register, login, me, logout } from '../controllers/auth_controller';

const router = Router();

router.post('/register', register);       // POST /api/auth/register
router.post('/login', login);             // POST /api/auth/login
router.get('/me', authenticate, me);      // GET  /api/auth/me      (must be logged in)
router.post('/logout', logout);           // POST /api/auth/logout

export default router;
