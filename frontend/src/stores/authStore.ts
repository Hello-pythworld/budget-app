import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User, LoginRequest, RegisterRequest } from '../types'
import { authAPI } from '../api/authAPI'

export interface AuthStore {
  // State
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isLoading: boolean
  error: string | null

  // Actions
  register: (data: RegisterRequest) => Promise<void>
  login: (data: LoginRequest) => Promise<void>
  logout: () => Promise<void>
  updateName: (name: string) => Promise<void>
  setAuth: (user: User, accessToken: string) => void
  clearError: () => void
  checkAuth: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      // Initial state
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      // 회원가입
      register: async (data: RegisterRequest) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authAPI.register(data)

          if (response.data.success) {
            const { user, tokens } = response.data.data
            localStorage.setItem('accessToken', tokens.accessToken)
            localStorage.setItem('refreshToken', tokens.refreshToken)

            set({
              user,
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              isLoading: false
            })
          }
        } catch (error: any) {
          const message =
            error.response?.data?.message ||
            error.message ||
            '회원가입에 실패했습니다'
          set({ error: message, isLoading: false })
          throw error
        }
      },

      // 로그인
      login: async (data: LoginRequest) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authAPI.login(data)

          if (response.data.success) {
            const { user, tokens } = response.data.data
            localStorage.setItem('accessToken', tokens.accessToken)
            localStorage.setItem('refreshToken', tokens.refreshToken)

            set({
              user,
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              isLoading: false
            })
          }
        } catch (error: any) {
          const message =
            error.response?.data?.message ||
            error.message ||
            '로그인에 실패했습니다'
          set({ error: message, isLoading: false })
          throw error
        }
      },

      // 로그아웃
      logout: async () => {
        set({ isLoading: true, error: null })
        try {
          await authAPI.logout()
        } catch (error) {
          console.error('로그아웃 중 오류 발생:', error)
        } finally {
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isLoading: false
          })
        }
      },

      // 소셜 로그인 후 상태 설정
      setAuth: (user: User, accessToken: string) => {
        set({ user, accessToken, isAuthenticated: true } as any)
      },

      // 이름 변경
      updateName: async (name: string) => {
        const response = await authAPI.updateProfile(name)
        set(state => ({ user: state.user ? { ...state.user, name: response.name } : null }))
      },

      // 에러 초기화
      clearError: () => set({ error: null }),

      // 인증 체크 (앱 로드 시)
      checkAuth: () => {
        const accessToken = localStorage.getItem('accessToken')
        const refreshToken = localStorage.getItem('refreshToken')

        if (accessToken && refreshToken) {
          set({ accessToken, refreshToken })
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken
      })
    }
  )
)
