import apiClient from './authAPI'
import { ApiResponse } from '../types'

export interface WealthItem {
  id: string
  name: string
  category: 'ASSET' | 'LIABILITY'
  type: string
  amount: number
  description: string | null
  icon: string
  color: string
  createdAt: string
}

export const WEALTH_TYPES = {
  ASSET: [
    { value: 'REAL_ESTATE', label: '부동산', icon: '🏠' },
    { value: 'VEHICLE', label: '차량', icon: '🚗' },
    { value: 'INVESTMENT_ASSET', label: '투자 자산', icon: '📈' },
    { value: 'OTHER_ASSET', label: '기타 자산', icon: '💎' }
  ],
  LIABILITY: [
    { value: 'MORTGAGE', label: '주택담보대출', icon: '🏦' },
    { value: 'LOAN', label: '신용/개인대출', icon: '💸' },
    { value: 'STUDENT_LOAN', label: '학자금대출', icon: '🎓' },
    { value: 'OTHER_LIABILITY', label: '기타 부채', icon: '📋' }
  ]
}

export const wealthAPI = {
  getAll: () => apiClient.get<ApiResponse<WealthItem[]>>('/wealth').then(r => r.data.data!),
  create: (data: object) => apiClient.post<ApiResponse<WealthItem>>('/wealth', data).then(r => r.data.data!),
  update: (id: string, data: object) => apiClient.put<ApiResponse<WealthItem>>(`/wealth/${id}`, data).then(r => r.data.data!),
  delete: (id: string) => apiClient.delete(`/wealth/${id}`)
}
