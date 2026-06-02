import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import * as budgetController from '../controllers/budgetController'

const router = Router()

router.get('/', authenticateToken, budgetController.getBudgets)
router.post('/', authenticateToken, budgetController.createBudget)
router.put('/:budgetId', authenticateToken, budgetController.updateBudget)
router.delete('/:budgetId', authenticateToken, budgetController.deleteBudget)

export default router
