import { Response } from 'express'
import { AuthenticatedRequest } from '../middleware/auth'
import * as categoryService from '../services/categoryService'
import * as response from '../utils/response'
import { CreateCategorySchema, UpdateCategorySchema } from '../types/category'
import { ErrorCode } from '../types/index'

export const getCategories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const categories = await categoryService.getCategories(userId)
    response.sendSuccess(res, 200, categories)
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const createCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const parsed = CreateCategorySchema.safeParse(req.body)
    if (!parsed.success) {
      response.sendError(res, 400, parsed.error.errors[0]?.message || '입력값 오류', ErrorCode.VALIDATION_ERROR)
      return
    }
    try {
      const category = await categoryService.createCategory(userId, parsed.data)
      response.sendSuccess(res, 201, category, '카테고리가 생성되었습니다')
    } catch (err: any) {
      if (err.message === 'CATEGORY_LIMIT_EXCEEDED') {
        response.sendError(res, 400, '카테고리는 최대 20개까지 생성 가능합니다', 'CATEGORY_LIMIT_EXCEEDED')
      } else throw err
    }
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const updateCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const { categoryId } = req.params
    const parsed = UpdateCategorySchema.safeParse(req.body)
    if (!parsed.success) {
      response.sendError(res, 400, parsed.error.errors[0]?.message || '입력값 오류', ErrorCode.VALIDATION_ERROR)
      return
    }
    try {
      const category = await categoryService.updateCategory(categoryId, userId, parsed.data)
      response.sendSuccess(res, 200, category, '카테고리가 수정되었습니다')
    } catch (err: any) {
      if (err.message === 'CATEGORY_NOT_FOUND') response.sendError(res, 404, '카테고리를 찾을 수 없습니다', 'NOT_FOUND')
      else if (err.message === 'CATEGORY_IS_SYSTEM') response.sendError(res, 400, '시스템 카테고리는 수정할 수 없습니다', 'FORBIDDEN')
      else throw err
    }
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const deleteCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const { categoryId } = req.params
    try {
      await categoryService.deleteCategory(categoryId, userId)
      response.sendSuccess(res, 200, null, '카테고리가 삭제되었습니다')
    } catch (err: any) {
      if (err.message === 'CATEGORY_NOT_FOUND') response.sendError(res, 404, '카테고리를 찾을 수 없습니다', 'NOT_FOUND')
      else if (err.message === 'CATEGORY_IS_SYSTEM') response.sendError(res, 400, '시스템 카테고리는 삭제할 수 없습니다', 'FORBIDDEN')
      else if (err.message === 'CATEGORY_IN_USE') response.sendError(res, 400, '사용 중인 카테고리는 삭제할 수 없습니다', 'CATEGORY_IN_USE')
      else throw err
    }
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}
