import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'
const KAKAO_JS_KEY = import.meta.env.VITE_KAKAO_JS_KEY || ''

export default function KakaoCallbackPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [error, setError] = useState('')

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('code')
    if (!code) { setError('인증 코드가 없습니다'); return }

    // Kakao SDK로 code → access_token 교환
    const Kakao = (window as any).Kakao

    const exchangeWithSDK = () => {
      if (!Kakao || !Kakao.isInitialized()) {
        // SDK 로드 대기
        setTimeout(exchangeWithSDK, 200)
        return
      }
      Kakao.Auth.getAccessToken?.()

      // REST API로 직접 교환
      axios.post('https://kauth.kakao.com/oauth/token', new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: KAKAO_JS_KEY,
        redirect_uri: `${window.location.origin}/auth/callback/kakao`,
        code
      }), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      }).then(async tokenRes => {
        const accessToken = tokenRes.data.access_token
        const res = await axios.post(`${API_URL}/auth/oauth2/kakao`, { accessToken })
        const { user, tokens } = res.data.data
        localStorage.setItem('accessToken', tokens.accessToken)
        localStorage.setItem('refreshToken', tokens.refreshToken)
        setAuth(user, tokens.accessToken)
        navigate('/dashboard')
      }).catch(e => {
        setError(e.response?.data?.message || '카카오 로그인에 실패했습니다')
      })
    }

    exchangeWithSDK()
  }, [])

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
        <div className="bg-white rounded-xl p-8 text-center max-w-sm mx-4">
          <p className="text-2xl mb-3">😢</p>
          <p className="text-gray-700 mb-4">{error}</p>
          <button onClick={() => navigate('/login')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            로그인으로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-400 to-yellow-500 flex items-center justify-center">
      <div className="text-center text-white">
        <div className="text-4xl mb-3 animate-bounce">💬</div>
        <p className="font-medium">카카오 로그인 처리 중...</p>
      </div>
    </div>
  )
}
