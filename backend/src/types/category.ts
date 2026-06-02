import { z } from 'zod'

export const CreateCategorySchema = z.object({
  name: z.string().min(1, '카테고리 이름을 입력하세요').max(50),
  icon: z.string().default('tag'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, '올바른 색상 코드를 입력하세요').default('#9E9E9E'),
  type: z.enum(['INCOME', 'EXPENSE'], { required_error: '카테고리 유형을 선택하세요' })
})

export const UpdateCategorySchema = z.object({
  name: z.string().min(1).max(50).optional(),
  icon: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional()
})

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>
export type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>

export interface CategoryResponse {
  id: string
  userId: string | null
  name: string
  icon: string
  color: string
  type: string
  isSystem: boolean
  createdAt: string
}
