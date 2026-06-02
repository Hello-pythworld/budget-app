import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import { uploadReceipt } from '../middleware/upload'
import * as transactionController from '../controllers/transactionController'

const router = Router()

/**
 * 모든 거래 라우트는 인증 필수
 */

// POST /transactions - 거래 생성 (파일 업로드 선택)
router.post(
  '/',
  authenticateToken,
  uploadReceipt.single('receipt'),
  transactionController.createTransaction
)

// GET /transactions - 거래 목록 조회 (필터링, 페이징)
router.get('/', authenticateToken, transactionController.getTransactions)

// GET /transactions/:transactionId - 거래 상세 조회
router.get('/:transactionId', authenticateToken, transactionController.getTransaction)

// PUT /transactions/:transactionId - 거래 수정 (파일 업로드 선택)
router.put(
  '/:transactionId',
  authenticateToken,
  uploadReceipt.single('receipt'),
  transactionController.updateTransaction
)

// DELETE /transactions/:transactionId - 거래 삭제
router.delete('/:transactionId', authenticateToken, transactionController.deleteTransaction)

export default router
