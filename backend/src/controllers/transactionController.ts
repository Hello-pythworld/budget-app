import { Response } from 'express'
import { AuthenticatedRequest } from '../middleware/auth'
import * as transactionService from '../services/transactionService'
import * as response from '../utils/response'
import {
  CreateTransactionSchema,
  GetTransactionsSchema,
  UpdateTransactionSchema
} from '../types/transaction'
import { ErrorCode } from '../types/index'
import { getReceiptUrl, extractFilenameFromUrl } from '../middleware/upload'

/**
 * POST /api/v1/transactions
 * 거래 생성 (파일 업로드 선택)
 */
export const createTransaction = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const validationResult = CreateTransactionSchema.safeParse(req.body)
    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    // 파일 업로드 처리
    let receiptUrl: string | undefined
    if (req.file) {
      receiptUrl = getReceiptUrl(req.file.filename)
    }

    try {
      const transaction = await transactionService.createTransaction(
        userId,
        validationResult.data,
        receiptUrl
      )
      response.sendSuccess(res, 201, transaction, '거래가 생성되었습니다')
    } catch (error: any) {
      if (error.message === 'ACCOUNT_NOT_FOUND') {
        response.sendError(res, 404, '계좌를 찾을 수 없습니다', 'NOT_FOUND')
      } else {
        throw error
      }
    }
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}

/**
 * GET /api/v1/transactions
 * 거래 목록 조회 (페이징, 필터링)
 */
export const getTransactions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const filters = GetTransactionsSchema.safeParse({
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      accountId: req.query.accountId,
      categoryId: req.query.categoryId,
      type: req.query.type,
      page: req.query.page ? parseInt(req.query.page as string) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined
    })

    if (!filters.success) {
      const message = filters.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    const result = await transactionService.getTransactions(userId, filters.data)
    response.sendSuccess(res, 200, result)
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}

/**
 * GET /api/v1/transactions/:transactionId
 * 거래 상세 조회
 */
export const getTransaction = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const { transactionId } = req.params

    try {
      const transaction = await transactionService.getTransactionById(transactionId, userId)
      response.sendSuccess(res, 200, transaction)
    } catch (error: any) {
      if (error.message === 'TRANSACTION_NOT_FOUND') {
        response.sendError(res, 404, '거래를 찾을 수 없습니다', 'NOT_FOUND')
      } else {
        throw error
      }
    }
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}

/**
 * PUT /api/v1/transactions/:transactionId
 * 거래 수정
 */
export const updateTransaction = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const { transactionId } = req.params

    const validationResult = UpdateTransactionSchema.safeParse(req.body)
    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    let newReceiptUrl: string | undefined
    if (req.file) {
      newReceiptUrl = getReceiptUrl(req.file.filename)
    }

    try {
      const transaction = await transactionService.updateTransaction(
        transactionId,
        userId,
        validationResult.data,
        newReceiptUrl
      )
      response.sendSuccess(res, 200, transaction, '거래가 수정되었습니다')
    } catch (error: any) {
      if (error.message === 'TRANSACTION_NOT_FOUND') {
        response.sendError(res, 404, '거래를 찾을 수 없습니다', 'NOT_FOUND')
      } else if (error.message === 'ACCOUNT_NOT_FOUND') {
        response.sendError(res, 404, '계좌를 찾을 수 없습니다', 'NOT_FOUND')
      } else {
        throw error
      }
    }
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}

/**
 * DELETE /api/v1/transactions/:transactionId
 * 거래 삭제
 */
export const deleteTransaction = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const { transactionId } = req.params

    try {
      await transactionService.deleteTransaction(transactionId, userId)
      response.sendSuccess(res, 200, null, '거래가 삭제되었습니다')
    } catch (error: any) {
      if (error.message === 'TRANSACTION_NOT_FOUND') {
        response.sendError(res, 404, '거래를 찾을 수 없습니다', 'NOT_FOUND')
      } else {
        throw error
      }
    }
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}
