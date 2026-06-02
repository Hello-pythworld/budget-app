import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import * as accountController from '../controllers/accountController'

const router = Router()

/**
 * 모든 계좌 라우트는 인증 필수
 */

// POST /accounts - 계좌 생성
router.post('/', authenticateToken, accountController.createAccount)

// GET /accounts - 사용자의 모든 계좌 조회
router.get('/', authenticateToken, accountController.getAccounts)

// GET /accounts/:accountId - 계좌 상세 조회
router.get('/:accountId', authenticateToken, accountController.getAccount)

// PUT /accounts/:accountId - 계좌 수정
router.put('/:accountId', authenticateToken, accountController.updateAccount)

// DELETE /accounts/:accountId - 계좌 삭제
router.delete('/:accountId', authenticateToken, accountController.deleteAccount)

export default router
