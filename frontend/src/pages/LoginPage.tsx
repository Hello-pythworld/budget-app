import { useState, useEffect } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '../stores/authStore'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
const KAKAO_JS_KEY = import.meta.env.VITE_KAKAO_JS_KEY || ''

const loginSchema = z.object({
  email: z.string().email('유효한 이메일을 입력하세요'),
  password: z.string().min(1, '비밀번호를 입력하세요')
})

type LoginFormData = z.infer<typeof loginSchema>

export const LoginPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isExpired = searchParams.get('expired') === 'true'
  const { login, setAuth, isLoading, error, clearError } = useAuthStore()
  const [formError, setFormError] = useState<string | null>(null)
  const [socialLoading, setSocialLoading] = useState<'google' | 'kakao' | null>(null)

  // Google 버튼 초기화
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => {
      (window as any).google?.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleResponse
      })
      ;(window as any).google?.accounts.id.renderButton(
        document.getElementById('google-btn'),
        { theme: 'outline', size: 'large', width: '100%', text: 'signin_with' }
      )
    }
    document.head.appendChild(script)
  }, [])

  // Kakao SDK 초기화
  useEffect(() => {
    if (!KAKAO_JS_KEY) return
    const script = document.createElement('script')
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.6.0/kakao.min.js'
    script.async = true
    script.onload = () => {
      const Kakao = (window as any).Kakao
      if (Kakao && !Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY)
    }
    document.head.appendChild(script)
  }, [])

  const handleGoogleResponse = async (response: any) => {
    setSocialLoading('google')
    try {
      const res = await axios.post(`${API_URL}/auth/oauth2/google`, { idToken: response.credential })
      const { user, tokens } = res.data.data
      localStorage.setItem('accessToken', tokens.accessToken)
      localStorage.setItem('refreshToken', tokens.refreshToken)
      setAuth(user, tokens.accessToken)
      navigate('/dashboard')
    } catch (e: any) {
      setFormError(e.response?.data?.message || 'Google 로그인에 실패했습니다')
    } finally {
      setSocialLoading(null)
    }
  }

  const handleKakaoLogin = () => {
    const Kakao = (window as any).Kakao
    if (!Kakao || !Kakao.isInitialized()) {
      setFormError('Kakao SDK가 초기화되지 않았습니다. 잠시 후 다시 시도하세요')
      return
    }
    setSocialLoading('kakao')
    // SDK 2.x: authorize() 리다이렉트 방식
    Kakao.Auth.authorize({
      redirectUri: `${window.location.origin}/auth/callback/kakao`
    })
  }

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema)
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      setFormError(null)
      clearError()
      await login(data)
      navigate('/dashboard')
    } catch (error: any) {
      setFormError(error.response?.data?.message || '로그인에 실패했습니다')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">가계부</h1>
          <p className="text-gray-600">로그인</p>
        </div>

        {/* 세션 만료 안내 */}
        {isExpired && (
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm flex items-center gap-2">
            <span>⚠️</span>
            <span>세션이 만료되었습니다. 다시 로그인해주세요.</span>
          </div>
        )}

        {/* Error Messages */}
        {(error || formError) && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error || formError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              이메일
            </label>
            <input
              {...register('email')}
              type="email"
              placeholder="example@email.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              비밀번호
            </label>
            <input
              {...register('password')}
              type="password"
              placeholder="••••••••"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 소셜 로그인 */}
        <div className="mt-6">
          <div className="relative mb-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-white text-gray-400">또는 소셜 로그인</span>
            </div>
          </div>

          <div className="space-y-3">
            {/* Google 버튼 - Google SDK가 자동 렌더링 */}
            {GOOGLE_CLIENT_ID ? (
              <div id="google-btn" className="w-full" />
            ) : (
              <div className="w-full py-2 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-lg">
                Google Client ID 미설정
              </div>
            )}

            {/* Kakao 버튼 */}
            {KAKAO_JS_KEY ? (
              <button type="button" onClick={handleKakaoLogin}
                disabled={socialLoading === 'kakao'}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#FEE500] hover:bg-[#F0D800] rounded-lg text-sm font-medium text-gray-900 transition-colors disabled:opacity-60">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path fillRule="evenodd" clipRule="evenodd" d="M9 0C4.029 0 0 3.233 0 7.22c0 2.551 1.696 4.796 4.268 6.097L3.15 17.1a.27.27 0 0 0 .405.288L8.1 14.36c.296.023.596.035.9.035 4.971 0 9-3.233 9-7.175C18 3.233 13.971 0 9 0Z" fill="#1A1A1A"/>
                </svg>
                {socialLoading === 'kakao' ? '로그인 중...' : '카카오로 로그인'}
              </button>
            ) : (
              <div className="w-full py-2 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-lg">
                Kakao JS Key 미설정
              </div>
            )}
          </div>
        </div>

        {/* Divider */}
        <div className="mt-6 pt-6 border-t border-gray-200 space-y-2">
          <p className="text-center text-gray-600 text-sm">
            계정이 없으신가요?{' '}
            <Link to="/register" className="text-blue-500 hover:text-blue-600 font-medium">
              회원가입
            </Link>
          </p>
          <div className="flex justify-center gap-4 text-sm">
            <Link to="/find-id" className="text-gray-400 hover:text-blue-500 transition-colors">
              아이디 찾기
            </Link>
            <span className="text-gray-300">|</span>
            <Link to="/reset-password" className="text-gray-400 hover:text-blue-500 transition-colors">
              비밀번호 초기화
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
