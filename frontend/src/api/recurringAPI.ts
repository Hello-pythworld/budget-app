import apiClient from './authAPI'
import { ApiResponse } from '../types'

export interface RecurringTransaction {
  id: string
  type: 'INCOME' | 'EXPENSE'
  amount: number
  description: string
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  dayOfMonth: number
  nextExecuteDate: string
  lastExecutedDate: string | null
  isActive: boolean
  accountId: string
  accountName: string
  categoryId: string | null
  categoryName: string | null
  categoryIcon: string | null
}

export const recurringAPI = {
  getAll: () => apiClient.get<ApiResponse<RecurringTransaction[]>>('/recurring').then(r => r.data.data!),
  create: (data: object) => apiClient.post<ApiResponse<RecurringTransaction>>('/recurring', data).then(r => r.data.data!),
  update: (id: string, data: object) => apiClient.put<ApiResponse<RecurringTransaction>>(`/recurring/${id}`, data).then(r => r.data.data!),
  delete: (id: string) => apiClient.delete(`/recurring/${id}`)
}
