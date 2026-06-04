import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { categoryAPI } from '../api/categoryAPI'
import { Category } from '../types'
import apiClient from '../api/authAPI'
import { useAuthStore } from '../stores/authStore'

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, '현재 비밀번호를 입력하세요'),
    newPassword: z
      .string()
      .min(8, '8자 이상이어야 합니다')
      .regex(/[A-Z]/, '대문자를 1개 이상 포함해야 합니다')
      .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, '특수문자를 1개 이상 포함해야 합니다'),
    confirmPassword: z.string().min(1, '비밀번호 확인을 입력하세요')
  })
  .refine(d => d.newPassword === d.confirmPassword, {
    message: '새 비밀번호가 일치하지 않습니다',
    path: ['confirmPassword']
  })

type PasswordForm = z.infer<typeof passwordSchema>

const EMOJIS = ['🏠', '🍔', '🚗', '💄', '📚', '🎮', '✈️', '💊', '🐶', '🎬', '🏋️', '☕', '🛒', '💡', '🎁']
const COLORS = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#95E1D3', '#A8E6CF', '#C7CEEA', '#FFB347', '#B19CD9', '#87CEEB', '#DDA0DD']

export default function SettingsPage() {
  const { user, updateName } = useAuthStore()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // 이름 변경
  const [nameInput, setNameInput] = useState(user?.name ?? '')
  const [nameSuccess, setNameSuccess] = useState('')
  const [nameError, setNameError] = useState('')
  const [nameSaving, setNameSaving] = useState(false)

  const onUpdateName = async () => {
    if (!nameInput.trim()) { setNameError('이름을 입력하세요'); return }
    setNameSaving(true); setNameSuccess(''); setNameError('')
    try {
      await updateName(nameInput.trim())
      setNameSuccess('이름이 변경되었습니다')
    } catch (e: any) {
      setNameError(e.response?.data?.message || '변경에 실패했습니다')
    } finally {
      setNameSaving(false)
    }
  }

  const { register: regPw, handleSubmit: handlePw, reset: resetPw, formState: { errors: pwErrors, isSubmitting: pwSubmitting } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema)
  })
  const [pwSuccess, setPwSuccess] = useState('')
  const [pwError, setPwError] = useState('')

  const onChangePassword = async (data: PasswordForm) => {
    setPwSuccess('')
    setPwError('')
    try {
      await apiClient.patch('/auth/password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword
      })
      setPwSuccess('비밀번호가 변경되었습니다')
      resetPw()
    } catch (e: any) {
      setPwError(e.response?.data?.message || '비밀번호 변경에 실패했습니다')
    }
  }
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState<Category | null>(null)
  const [form, setForm] = useState({ name: '', icon: '🏷️', color: '#9E9E9E', type: 'EXPENSE' as 'INCOME' | 'EXPENSE' })
  const [error, setError] = useState('')

  useEffect(() => { load() }, [])

  const load = async () => {
    try { setCategories(await categoryAPI.getAll()) }
    finally { setLoading(false) }
  }

  const openCreate = () => {
    setForm({ name: '', icon: '🏷️', color: '#9E9E9E', type: 'EXPENSE' })
    setEditTarget(null)
    setError('')
    setShowModal(true)
  }

  const openEdit = (cat: Category) => {
    setForm({ name: cat.name, icon: cat.icon, color: cat.color, type: cat.type as 'INCOME' | 'EXPENSE' })
    setEditTarget(cat)
    setError('')
    setShowModal(true)
  }

  const save = async () => {
    if (!form.name.trim()) { setError('카테고리 이름을 입력하세요'); return }
    try {
      if (editTarget) {
        await categoryAPI.update(editTarget.id, { name: form.name, icon: form.icon, color: form.color })
      } else {
        await categoryAPI.create(form)
      }
      setShowModal(false)
      load()
    } catch (e: any) {
      setError(e.response?.data?.message || '처리에 실패했습니다')
    }
  }

  const handleDelete = async (cat: Category) => {
    if (!confirm(`"${cat.name}" 카테고리를 삭제하시겠습니까?`)) return
    try {
      await categoryAPI.delete(cat.id)
      load()
    } catch (e: any) {
      alert(e.response?.data?.message || '삭제에 실패했습니다')
    }
  }

  const expenseCategories = categories.filter(c => c.type === 'EXPENSE')
  const incomeCategories = categories.filter(c => c.type === 'INCOME')

  const renderCategory = (cat: Category) => (
    <div key={cat.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-3">
        <span className="w-8 h-8 flex items-center justify-center rounded-full text-lg"
          style={{ backgroundColor: cat.color + '33' }}>{cat.icon}</span>
        <span className="text-sm font-medium text-gray-800">{cat.name}</span>
        {cat.isSystem && <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">기본</span>}
      </div>
      {!cat.isSystem && (
        <div className="flex gap-3">
          <button onClick={() => openEdit(cat)} className="text-xs text-blue-600 hover:underline">수정</button>
          <button onClick={() => handleDelete(cat)} className="text-xs text-red-400 hover:underline">삭제</button>
        </div>
      )}
    </div>
  )

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">설정</h1>
        <button onClick={openCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          + 카테고리 추가
        </button>
      </div>

      {/* 프로필 수정 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">프로필 수정</h2>
        {nameSuccess && <p className="text-green-600 text-sm mb-3 bg-green-50 p-2 rounded-lg">{nameSuccess}</p>}
        {nameError && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded-lg">{nameError}</p>}
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">이메일</label>
            <input value={user?.email ?? ''} disabled
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-400 cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">이름</label>
            <div className="flex gap-2">
              <input value={nameInput} onChange={e => setNameInput(e.target.value)}
                placeholder="이름 입력"
                className="flex-1 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
              <button onClick={onUpdateName} disabled={nameSaving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
                {nameSaving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 비밀번호 변경 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">비밀번호 변경</h2>
        {pwSuccess && <p className="text-green-600 text-sm mb-3 bg-green-50 p-2 rounded-lg">{pwSuccess}</p>}
        {pwError && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded-lg">{pwError}</p>}
        <form onSubmit={handlePw(onChangePassword)} className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">현재 비밀번호</label>
            <input {...regPw('currentPassword')} type="password" placeholder="현재 비밀번호"
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
            {pwErrors.currentPassword && <p className="text-red-500 text-xs mt-1">{pwErrors.currentPassword.message}</p>}
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">새 비밀번호</label>
            <input {...regPw('newPassword')} type="password" placeholder="8자 이상, 대문자·특수문자 포함"
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
            {pwErrors.newPassword && <p className="text-red-500 text-xs mt-1">{pwErrors.newPassword.message}</p>}
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">새 비밀번호 확인</label>
            <input {...regPw('confirmPassword')} type="password" placeholder="새 비밀번호 재입력"
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
            {pwErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">{pwErrors.confirmPassword.message}</p>}
          </div>
          <button type="submit" disabled={pwSubmitting}
            className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
            {pwSubmitting ? '변경 중...' : '비밀번호 변경'}
          </button>
        </form>
      </div>

      {loading ? <p className="text-gray-400">불러오는 중...</p> : (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h2 className="text-sm font-semibold text-gray-500 mb-3 flex items-center gap-2">
              <span className="text-red-400">●</span> 지출 카테고리
            </h2>
            {expenseCategories.map(renderCategory)}
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h2 className="text-sm font-semibold text-gray-500 mb-3 flex items-center gap-2">
              <span className="text-blue-400">●</span> 수입 카테고리
            </h2>
            {incomeCategories.map(renderCategory)}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900 mb-5">
              {editTarget ? '카테고리 수정' : '카테고리 추가'}
            </h3>
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

            <div className="space-y-4">
              {/* 유형 (추가 시에만) */}
              {!editTarget && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">유형</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['EXPENSE', 'INCOME'] as const).map(t => (
                      <button key={t} type="button" onClick={() => setForm(f => ({ ...f, type: t }))}
                        className={`py-2 rounded-lg border text-sm font-medium transition-colors ${
                          form.type === t
                            ? t === 'EXPENSE' ? 'bg-red-100 text-red-700 border-red-300' : 'bg-blue-100 text-blue-700 border-blue-300'
                            : 'border-gray-200 text-gray-500'
                        }`}>
                        {t === 'EXPENSE' ? '지출' : '수입'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 이름 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">카테고리 이름</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="예: 여행"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>

              {/* 아이콘 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">아이콘</label>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map(e => (
                    <button key={e} type="button" onClick={() => setForm(f => ({ ...f, icon: e }))}
                      className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-colors ${
                        form.icon === e ? 'bg-blue-100 ring-2 ring-blue-400' : 'bg-gray-100 hover:bg-gray-200'
                      }`}>{e}</button>
                  ))}
                </div>
              </div>

              {/* 색상 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">색상</label>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                취소
              </button>
              <button onClick={save}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                {editTarget ? '수정' : '추가'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
