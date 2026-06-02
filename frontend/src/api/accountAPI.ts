import apiClient from './authAPI'
import { Account, ApiResponse } from '../types'

export type AccountType = 'CHECKING' | 'SAVINGS' | 'CARD' | 'CASH' | 'INVESTMENT' | 'OTHER'

export interface CreateAccountInput {
  name: string
  type: AccountType
  balance?: number
  color?: string
  icon?: string
}

export interface UpdateAccountInput {
  name?: string
  type?: AccountType
  balance?: number
  color?: string
  icon?: string
  isActive?: boolean
}

export const accountAPI = {
  getAll: () =>
    apiClient.get<ApiResponse<Account[]>>('/accounts').then((r) => r.data.data!),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Account>>(`/accounts/${id}`).then((r) => r.data.data!),

  create: (data: CreateAccountInput) =>
    apiClient.post<ApiResponse<Account>>('/accounts', data).then((r) => r.data.data!),

  update: (id: string, data: UpdateAccountInput) =>
    apiClient.put<ApiResponse<Account>>(`/accounts/${id}`, data).then((r) => r.data.data!),

  delete: (id: string) =>
    apiClient.delete<ApiResponse>(`/accounts/${id}`).then((r) => r.data)
}
