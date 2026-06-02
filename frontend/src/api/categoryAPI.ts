import apiClient from './authAPI'
import { Category, ApiResponse } from '../types'

export const categoryAPI = {
  getAll: () =>
    apiClient.get<ApiResponse<Category[]>>('/categories').then((r) => r.data.data!),

  create: (data: { name: string; icon: string; color: string; type: 'INCOME' | 'EXPENSE' }) =>
    apiClient.post<ApiResponse<Category>>('/categories', data).then((r) => r.data.data!),

  update: (id: string, data: { name?: string; icon?: string; color?: string }) =>
    apiClient.put<ApiResponse<Category>>(`/categories/${id}`, data).then((r) => r.data.data!),

  delete: (id: string) =>
    apiClient.delete<ApiResponse>(`/categories/${id}`).then((r) => r.data)
}
