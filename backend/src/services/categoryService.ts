import { prisma } from './index'
import { CreateCategoryInput, UpdateCategoryInput, CategoryResponse } from '../types/category'

export const getCategories = async (userId: string): Promise<CategoryResponse[]> => {
  const categories = await prisma.category.findMany({
    where: {
      OR: [
        { userId: null },   // 시스템 카테고리
        { userId }          // 사용자 커스텀 카테고리
      ]
    },
    orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }]
  })
  return categories.map(formatCategoryResponse)
}

export const getCategoryById = async (categoryId: string, userId: string): Promise<CategoryResponse> => {
  const category = await prisma.category.findFirst({
    where: {
      id: categoryId,
      OR: [{ userId: null }, { userId }]
    }
  })
  if (!category) throw new Error('CATEGORY_NOT_FOUND')
  return formatCategoryResponse(category)
}

export const createCategory = async (userId: string, data: CreateCategoryInput): Promise<CategoryResponse> => {
  const count = await prisma.category.count({ where: { userId } })
  if (count >= 20) throw new Error('CATEGORY_LIMIT_EXCEEDED')

  const category = await prisma.category.create({
    data: { userId, name: data.name, icon: data.icon, color: data.color, type: data.type, isSystem: false }
  })
  return formatCategoryResponse(category)
}

export const updateCategory = async (
  categoryId: string,
  userId: string,
  data: UpdateCategoryInput
): Promise<CategoryResponse> => {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } })
  if (!category) throw new Error('CATEGORY_NOT_FOUND')
  if (category.isSystem) throw new Error('CATEGORY_IS_SYSTEM')

  const updated = await prisma.category.update({
    where: { id: categoryId },
    data: { ...data }
  })
  return formatCategoryResponse(updated)
}

export const deleteCategory = async (categoryId: string, userId: string): Promise<void> => {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } })
  if (!category) throw new Error('CATEGORY_NOT_FOUND')
  if (category.isSystem) throw new Error('CATEGORY_IS_SYSTEM')

  const used = await prisma.transaction.count({ where: { categoryId } })
  if (used > 0) throw new Error('CATEGORY_IN_USE')

  await prisma.category.delete({ where: { id: categoryId } })
}

const formatCategoryResponse = (c: any): CategoryResponse => ({
  id: c.id,
  userId: c.userId,
  name: c.name,
  icon: c.icon,
  color: c.color,
  type: c.type,
  isSystem: c.isSystem,
  createdAt: c.createdAt.toISOString()
})
