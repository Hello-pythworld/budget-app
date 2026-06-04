import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '../stores/authStore'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'

const registerSchema = z
  .object({
    email: z.string().email('유효한 이메일을 입력하세요'),
    name: z.string().min(2, '이름은 2자 이상이어야 합니다'),
    password: z
      .string()
      .min(8, '비밀번호는 8자 이상이어야 합니다')
      .regex(/[A-Z]/, '대문자를 1개 이상 포함해야 합니다')
      .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, '특수문자를 1개 이상 포함해야 합니다'),
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다',
    path: ['confirmPassword']
  })

type RegisterFormData = z.infer<typeof registerSchema>

export const RegisterPage = () => {
  const navigate = useNavigate()
  const { register: registerUser, isLoading, error, clearError } = useAuthStore()
  const [formError, setFormError] = useState<string | null>(null)

  // 이메일 인증 상태
  const [emailForVerify, setEmailForVerify] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [verified, setVerified] = useState(false)
  const [sendingCode, setSendingCode] = useState(false)
  const [verifyingCode, setVerifyingCode] = useState(false)
  const [verifyMsg, setVerifyMsg] = useState('')

  const handleSendCode = async (email: string) => {
    if (!email) { setVerifyMsg('이메일을 먼저 입력하세요'); return }
    setSendingCode(true); setVerifyMsg('')
    try {
      await axios.post(`${API_URL}/auth/send-code`, { email })
      setEmailForVerify(email)
      setCodeSent(true)
      setVerifyMsg('✅ 인증 코드가 발송되었습니다. 이메일을 확인하세요.')
    } catch (e: any) {
      setVerifyMsg('❌ ' + (e.response?.data?.message || '발송에 실패했습니다'))
    } finally {
      setSendingCode(false)
    }
  }

  const handleVerifyCode = async () => {
    setVerifyingCode(true); setVerifyMsg('')
    try {
      await axios.post(`${API_URL}/auth/verify-code`, { email: emailForVerify, code: codeInput })
      setVerified(true)
      setVerifyMsg('✅ 이메일 인증이 완료되었습니다!')
    } catch (e: any) {
      setVerifyMsg('❌ ' + (e.response?.data?.message || '인증에 실패했습니다'))
    } finally {
      setVerifyingCode(false)
    }
  }

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors }
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema)
  })

  const onSubmit = async (data: RegisterFormData) => {
    if (!verified) { setFormError('이메일 인증을 완료해주세요'); return }
    try {
      setFormError(null)
      clearError()
      await registerUser({
        email: data.email,
        name: data.name,
        password: data.password
      })
      navigate('/dashboard')
    } catch (error: any) {
      setFormError(
        error.response?.data?.message || '회원가입에 실패했습니다'
      )
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">가계부</h1>
          <p className="text-gray-600">회원가입</p>
        </div>

        {/* Error Messages */}
        {(error || formError) && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error || formError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email + 인증 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">이메일</label>
            <div className="flex gap-2">
              <input
                {...register('email')}
                type="email"
                placeholder="example@email.com"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                disabled={isLoading || verified}
              />
              <button type="button" disabled={sendingCode || verified}
                onClick={() => handleSendCode(getValues('email'))}
                className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  verified ? 'bg-green-100 text-green-700 cursor-default'
                  : 'bg-green-500 hover:bg-green-600 text-white disabled:opacity-60'}`}>
                {verified ? '✓ 인증됨' : sendingCode ? '발송 중...' : '코드 발송'}
              </button>
            </div>
            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>}

            {/* 코드 입력 */}
            {codeSent && !verified && (
              <div className="flex gap-2 mt-2">
                <input value={codeInput} onChange={e => setCodeInput(e.target.value)}
                  placeholder="6자리 인증 코드"
                  maxLength={6}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-center tracking-widest text-lg font-bold" />
                <button type="button" onClick={handleVerifyCode} disabled={verifyingCode || codeInput.length !== 6}
                  className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-60">
                  {verifyingCode ? '확인 중...' : '확인'}
                </button>
              </div>
            )}
            {verifyMsg && (
              <p className={`mt-1 text-xs ${verifyMsg.startsWith('✅') ? 'text-green-600' : 'text-red-500'}`}>
                {verifyMsg}
              </p>
            )}
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              이름
            </label>
            <input
              {...register('name')}
              type="text"
              placeholder="홍길동"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={isLoading}
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>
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
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={isLoading}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              비밀번호 확인
            </label>
            <input
              {...register('confirmPassword')}
              type="password"
              placeholder="••••••••"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={isLoading}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-500">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors"
          >
            {isLoading ? '가입 중...' : '회원가입'}
          </button>
        </form>

        {/* Divider */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-center text-gray-600 text-sm">
            이미 계정이 있으신가요?{' '}
            <Link
              to="/login"
              className="text-green-500 hover:text-green-600 font-medium"
            >
              로그인
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
