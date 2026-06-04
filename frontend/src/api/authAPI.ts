import axios, { AxiosInstance } from 'axios'
import { ApiResponse, LoginRequest, RegisterRequest } from '../types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'

const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
})

// 요청 인터셉터 - 토큰 자동 추가
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 응답 인터셉터 - 토큰 만료 처리
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const is401 = error.response?.status === 401
    const isAuthEndpoint = originalRequest?.url?.includes('/auth/')
    const alreadyRetried = originalRequest?._retry

    if (is401 && !isAuthEndpoint && !alreadyRetried) {
      originalRequest._retry = true

      const refreshToken = localStorage.getItem('refreshToken')
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken })
          const newAccessToken = res.data.data?.accessToken
          if (newAccessToken) {
            localStorage.setItem('accessToken', newAccessToken)
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            return apiClient(originalRequest)   // 원래 요청 재시도
          }
        } catch {
          // 리프레시 토큰도 만료됨
        }
      }

      // 리프레시 실패 → 로그아웃 처리 후 로그인 이동
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      window.location.href = '/login?expired=true'
      return Promise.reject(error)
    }

    return Promise.reject(error)
  }
)

export const authAPI = {
  register: (data: RegisterRequest) =>
    apiClient.post<ApiResponse>('/auth/register', data),

  login: (data: LoginRequest) =>
    apiClient.post<ApiResponse>('/auth/login', data),

  refresh: (refreshToken: string) =>
    apiClient.post<ApiResponse>('/auth/refresh', { refreshToken }),

  logout: () =>
    apiClient.post<ApiResponse>('/auth/logout', {}),

  updateProfile: (name: string) =>
    apiClient.patch<ApiResponse<{ id: string; email: string; name: string }>>('/auth/profile', { name })
      .then(r => r.data.data!)
}

export default apiClient
