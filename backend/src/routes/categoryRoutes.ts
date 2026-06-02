import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import * as categoryController from '../controllers/categoryController'

const router = Router()

router.get('/', authenticateToken, categoryController.getCategories)
router.post('/', authenticateToken, categoryController.createCategory)
router.put('/:categoryId', authenticateToken, categoryController.updateCategory)
router.delete('/:categoryId', authenticateToken, categoryController.deleteCategory)

export default router
