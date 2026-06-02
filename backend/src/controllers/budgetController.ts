import { Response } from 'express'
import { AuthenticatedRequest } from '../middleware/auth'
import * as budgetService from '../services/budgetService'
import * as response from '../utils/response'
import { ErrorCode } from '../types/index'
import { z } from 'zod'

const CreateBudgetSchema = z.object({
  categoryId: z.string().min(1, '카테고리를 선택하세요'),
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
  amount: z.number().positive('예산은 0보다 커야 합니다')
})

const UpdateBudgetSchema = z.object({
  amount: z.number().positive('예산은 0보다 커야 합니다')
})

export const getBudgets = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const filters = {
      year: req.query.year ? parseInt(req.query.year as string) : undefined,
      month: req.query.month ? parseInt(req.query.month as string) : undefined,
      categoryId: req.query.categoryId as string | undefined
    }
    const budgets = await budgetService.getBudgets(userId, filters)
    response.sendSuccess(res, 200, budgets)
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const createBudget = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const parsed = CreateBudgetSchema.safeParse(req.body)
    if (!parsed.success) {
      response.sendError(res, 400, parsed.error.errors[0]?.message || '입력값 오류', ErrorCode.VALIDATION_ERROR)
      return
    }
    try {
      const budget = await budgetService.createBudget(userId, parsed.data)
      response.sendSuccess(res, 201, budget, '예산이 설정되었습니다')
    } catch (err: any) {
      if (err.message === 'BUDGET_ALREADY_EXISTS') {
        response.sendError(res, 409, '해당 월/카테고리 예산이 이미 존재합니다', 'CONFLICT')
      } else throw err
    }
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const updateBudget = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const { budgetId } = req.params
    const parsed = UpdateBudgetSchema.safeParse(req.body)
    if (!parsed.success) {
      response.sendError(res, 400, parsed.error.errors[0]?.message || '입력값 오류', ErrorCode.VALIDATION_ERROR)
      return
    }
    try {
      const budget = await budgetService.updateBudget(budgetId, userId, parsed.data)
      response.sendSuccess(res, 200, budget, '예산이 수정되었습니다')
    } catch (err: any) {
      if (err.message === 'BUDGET_NOT_FOUND') response.sendError(res, 404, '예산을 찾을 수 없습니다', 'NOT_FOUND')
      else throw err
    }
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const deleteBudget = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const { budgetId } = req.params
    try {
      await budgetService.deleteBudget(budgetId, userId)
      response.sendSuccess(res, 200, null, '예산이 삭제되었습니다')
    } catch (err: any) {
      if (err.message === 'BUDGET_NOT_FOUND') response.sendError(res, 404, '예산을 찾을 수 없습니다', 'NOT_FOUND')
      else throw err
    }
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}
