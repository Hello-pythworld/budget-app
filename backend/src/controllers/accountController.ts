import { Response } from 'express'
import { AuthenticatedRequest } from '../middleware/auth'
import * as accountService from '../services/accountService'
import * as response from '../utils/response'
import { CreateAccountSchema, UpdateAccountSchema } from '../types/account'
import { ErrorCode } from '../types/index'

/**
 * POST /api/v1/accounts
 * 계좌 생성
 */
export const createAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const validationResult = CreateAccountSchema.safeParse(req.body)
    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    const account = await accountService.createAccount(userId, validationResult.data)
    response.sendSuccess(res, 201, account, '계좌가 생성되었습니다')
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}

/**
 * GET /api/v1/accounts
 * 사용자의 모든 계좌 조회
 */
export const getAccounts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const accounts = await accountService.getAccountsByUserId(userId)
    response.sendSuccess(res, 200, accounts)
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}

/**
 * GET /api/v1/accounts/:accountId
 * 계좌 상세 조회
 */
export const getAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const { accountId } = req.params

    try {
      const account = await accountService.getAccountById(accountId, userId)
      response.sendSuccess(res, 200, account)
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
 * PUT /api/v1/accounts/:accountId
 * 계좌 수정
 */
export const updateAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const { accountId } = req.params

    const validationResult = UpdateAccountSchema.safeParse(req.body)
    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    try {
      const account = await accountService.updateAccount(accountId, userId, validationResult.data)
      response.sendSuccess(res, 200, account, '계좌가 수정되었습니다')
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
 * DELETE /api/v1/accounts/:accountId
 * 계좌 삭제
 */
export const deleteAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    const { accountId } = req.params

    try {
      await accountService.deleteAccount(accountId, userId)
      response.sendSuccess(res, 200, null, '계좌가 삭제되었습니다')
    } catch (error: any) {
      if (error.message === 'ACCOUNT_NOT_FOUND') {
        response.sendError(res, 404, '계좌를 찾을 수 없습니다', 'NOT_FOUND')
      } else if (error.message === 'ACCOUNT_HAS_TRANSACTIONS') {
        response.sendError(res, 400, '거래 내역이 있는 계좌는 삭제할 수 없습니다', 'ACCOUNT_HAS_TRANSACTIONS')
      } else {
        throw error
      }
    }
  } catch (error: any) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}
