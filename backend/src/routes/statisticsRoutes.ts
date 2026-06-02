import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import * as statisticsController from '../controllers/statisticsController'

const router = Router()

router.get('/summary', authenticateToken, statisticsController.getMonthlySummary)
router.get('/categories', authenticateToken, statisticsController.getCategoryExpenses)
router.get('/trend', authenticateToken, statisticsController.getMonthlyTrend)
router.get('/budgets', authenticateToken, statisticsController.getBudgetStatus)

export default router
