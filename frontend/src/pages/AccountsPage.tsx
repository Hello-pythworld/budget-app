import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { accountAPI, CreateAccountInput } from '../api/accountAPI'
import { Account } from '../types'
import { AccountCardSkeleton } from '../components/ui/Skeleton'
import { useToastStore } from '../stores/toastStore'

const accountTypes = [
  { value: 'CHECKING', label: '입출금 통장' },
  { value: 'SAVINGS', label: '저축 통장' },
  { value: 'CARD', label: '신용/체크카드' },
  { value: 'CASH', label: '현금' },
  { value: 'INVESTMENT', label: '투자 계좌' },
  { value: 'OTHER', label: '기타' }
]

const colors = ['#4CAF50', '#2196F3', '#FF9800', '#E91E63', '#9C27B0', '#00BCD4']

const schema = z.object({
  name: z.string().min(1, '계좌명을 입력하세요'),
  type: z.string().min(1, '계좌 유형을 선택하세요'),
  balance: z.number().min(0).optional(),
  color: z.string().optional()
})
type FormData = z.infer<typeof schema>

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')

export default function AccountsPage() {
  const toast = useToastStore()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState<Account | null>(null)
  const [error, setError] = useState('')

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'CHECKING', color: '#4CAF50', balance: 0 }
  })
  const selectedColor = watch('color')

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      setAccounts(await accountAPI.getAll())
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    reset({ type: 'CHECKING', color: '#4CAF50', balance: 0 })
    setEditTarget(null)
    setError('')
    setShowModal(true)
  }

  const openEdit = (acc: Account) => {
    reset({ name: acc.name, type: acc.type, balance: Number(acc.balance), color: acc.color })
    setEditTarget(acc)
    setError('')
    setShowModal(true)
  }

  const onSubmit = async (data: FormData) => {
    try {
      if (editTarget) {
        await accountAPI.update(editTarget.id, data as CreateAccountInput)
        toast.success('계좌가 수정되었습니다')
      } else {
        await accountAPI.create(data as CreateAccountInput)
        toast.success('계좌가 추가되었습니다')
      }
      setShowModal(false)
      load()
    } catch (e: any) {
      setError(e.response?.data?.message || '처리에 실패했습니다')
    }
  }

  const handleDelete = async (acc: Account) => {
    if (!confirm(`"${acc.name}" 계좌를 삭제하시겠습니까?`)) return
    try {
      await accountAPI.delete(acc.id)
      toast.success(`"${acc.name}" 계좌가 삭제되었습니다`)
      load()
    } catch (e: any) {
      toast.error(e.response?.data?.message || '삭제에 실패했습니다')
    }
  }

  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0)

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">계좌 관리</h1>
          <p className="text-sm text-gray-500 mt-1">총 {accounts.length}개 계좌</p>
        </div>
        <button onClick={openCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
          + 계좌 추가
        </button>
      </div>

      {/* 총 자산 */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl p-6 text-white mb-6">
        <p className="text-blue-100 text-sm mb-1">총 자산</p>
        <p className="text-3xl font-bold">{fmt(totalBalance)}원</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <AccountCardSkeleton key={i} />)}
        </div>
      ) : accounts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🏦</p>
          <p className="font-medium">등록된 계좌가 없습니다</p>
          <button onClick={openCreate} className="mt-4 text-blue-600 text-sm hover:underline">
            첫 계좌 추가하기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {accounts.map(acc => (
            <div key={acc.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: acc.color }}>
                  {acc.name[0]}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{acc.name}</p>
                  <p className="text-xs text-gray-400">{accountTypes.find(t => t.value === acc.type)?.label}</p>
                  <p className="text-lg font-bold text-gray-800 mt-1">{fmt(Number(acc.balance))}원</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEdit(acc)}
                  className="text-gray-400 hover:text-blue-600 text-sm transition-colors">수정</button>
                <button onClick={() => handleDelete(acc)}
                  className="text-gray-400 hover:text-red-500 text-sm transition-colors">삭제</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 mb-5">
              {editTarget ? '계좌 수정' : '계좌 추가'}
            </h2>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">계좌명</label>
                <input {...register('name')} placeholder="예: 국민은행 입출금"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">계좌 유형</label>
                <select {...register('type')}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
                  {accountTypes.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">초기 잔액 (원)</label>
                <input {...register('balance', { valueAsNumber: true })} type="number" min={0}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">색상</label>
                <div className="flex gap-2">
                  {colors.map(c => (
                    <button key={c} type="button" onClick={() => setValue('color', c)}
                      className={`w-8 h-8 rounded-full transition-all ${selectedColor === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 hover:bg-gray-50">
                  취소
                </button>
                <button type="submit"
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  {editTarget ? '수정' : '추가'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
