import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorizeAdmin } from '../middleware/authorize';
import {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
} from '../controllers/categories_controller';

const router = Router();

// Reading: any logged-in user
router.get('/', authenticate, getAllCategories);            // GET    /api/categories?page=1&limit=10
router.get('/:id', authenticate, getCategoryById);          // GET    /api/categories/:id

// Changing: admins only
router.post('/', authenticate, authorizeAdmin, createCategory);         // POST   /api/categories
router.put('/:id', authenticate, authorizeAdmin, updateCategory);       // PUT    /api/categories/:id
router.delete('/:id', authenticate, authorizeAdmin, deleteCategory);    // DELETE /api/categories/:id

export default router;
