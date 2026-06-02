import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import apiClient from '../api/authAPI'

const schema = z.object({ name: z.string().min(1, '이름을 입력하세요') })
type FormData = z.infer<typeof schema>

export default function FindIdPage() {
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null)
  const [error, setError] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema)
  })

  const onSubmit = async (data: FormData) => {
    setError('')
    setMaskedEmail(null)
    try {
      const res = await apiClient.post<any>('/auth/find-id', { name: data.name })
      setMaskedEmail(res.data.data.maskedEmail)
    } catch (e: any) {
      setError(e.response?.data?.message || '해당 이름으로 가입된 계정이 없습니다')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">가계부</h1>
          <p className="text-gray-600">아이디 찾기</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>
        )}

        {maskedEmail ? (
          <div className="text-center">
            <div className="mb-6 p-5 bg-blue-50 border border-blue-200 rounded-xl">
              <p className="text-sm text-gray-500 mb-2">가입된 이메일</p>
              <p className="text-xl font-bold text-blue-600">{maskedEmail}</p>
            </div>
            <div className="flex gap-3">
              <Link to="/login"
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium text-center hover:bg-blue-700">
                로그인하기
              </Link>
              <Link to="/reset-password"
                className="flex-1 py-2.5 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium text-center hover:bg-gray-50">
                비밀번호 초기화
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
              <input {...register('name')} placeholder="가입 시 입력한 이름"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors">
              {isSubmitting ? '검색 중...' : '아이디 찾기'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-gray-200 flex justify-center gap-4 text-sm">
          <Link to="/login" className="text-blue-500 hover:underline">로그인</Link>
          <Link to="/register" className="text-blue-500 hover:underline">회원가입</Link>
          <Link to="/reset-password" className="text-blue-500 hover:underline">비밀번호 초기화</Link>
        </div>
      </div>
    </div>
  )
}
