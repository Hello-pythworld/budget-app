import apiClient from './authAPI'
import { ApiResponse } from '../types'

export interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: string | null
  color: string
  icon: string
  percentage: number
  createdAt: string
}

export const goalsAPI = {
  getAll: () => apiClient.get<ApiResponse<SavingsGoal[]>>('/goals').then(r => r.data.data!),
  create: (data: object) => apiClient.post<ApiResponse<SavingsGoal>>('/goals', data).then(r => r.data.data!),
  update: (id: string, data: object) => apiClient.put<ApiResponse<SavingsGoal>>(`/goals/${id}`, data).then(r => r.data.data!),
  delete: (id: string) => apiClient.delete(`/goals/${id}`)
}
