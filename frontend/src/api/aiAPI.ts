import apiClient from './authAPI'
import { ApiResponse } from '../types'

export interface AiAnalysis {
  score: number
  summary: string
  warnings: string[]
  tips: string[]
  praise: string
}

export const aiAPI = {
  analyze: (months = 3) =>
    apiClient.post<ApiResponse<AiAnalysis>>(`/ai/analyze?months=${months}`)
      .then(r => r.data.data!)
}
