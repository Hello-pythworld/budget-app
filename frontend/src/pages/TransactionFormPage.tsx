import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { transactionAPI } from '../api/transactionAPI'
import { categoryAPI } from '../api/categoryAPI'
import { accountAPI } from '../api/accountAPI'
import { Category, Account } from '../types'
import apiClient from '../api/authAPI'
import { useToastStore } from '../stores/toastStore'

const schema = z.object({
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']),
  amount: z.number().positive('금액은 0보다 커야 합니다'),
  date: z.string().min(1, '날짜를 선택하세요'),
  accountId: z.string().min(1, '계좌를 선택하세요'),
  categoryId: z.string().optional(),
  toAccountId: z.string().optional(),
  description: z.string().optional()
})
type FormData = z.infer<typeof schema>

const typeOptions = [
  { value: 'EXPENSE', label: '지출', color: 'bg-red-100 text-red-700 border-red-300' },
  { value: 'INCOME', label: '수입', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  { value: 'TRANSFER', label: '이체', color: 'bg-gray-100 text-gray-700 border-gray-300' }
]

export default function TransactionFormPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEdit = !!id

  const [categories, setCategories] = useState<Category[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [serverError, setServerError] = useState('')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const [existingReceiptUrl, setExistingReceiptUrl] = useState<string | null>(null)
  const [ocrLoading, setOcrLoading] = useState(false)
  const [ocrMessage, setOcrMessage] = useState('')

  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'EXPENSE',
      date: new Date().toISOString().split('T')[0],
      amount: undefined
    }
  })
  const selectedType = watch('type')

  useEffect(() => {
    Promise.all([categoryAPI.getAll(), accountAPI.getAll()]).then(([cats, accs]) => {
      setCategories(cats)
      setAccounts(accs)
    })
    if (isEdit) {
      transactionAPI.getById(id).then(tx => {
        reset({
          type: tx.type as 'INCOME' | 'EXPENSE' | 'TRANSFER',
          amount: Number(tx.amount),
          date: tx.date.split('T')[0],
          accountId: (tx as any).accountId,
          categoryId: (tx as any).categoryId ?? '',
          toAccountId: (tx as any).toAccountId ?? '',
          description: tx.description ?? ''
        })
        if (tx.receiptUrl) setExistingReceiptUrl(tx.receiptUrl)
      })
    }
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      alert('파일 크기는 5MB 이하여야 합니다')
      return
    }
    setReceiptFile(file)
    setReceiptPreview(URL.createObjectURL(file))
    setOcrMessage('')
  }

  const handleOcr = async () => {
    if (!receiptFile) return
    setOcrLoading(true)
    setOcrMessage('')
    try {
      const form = new FormData()
      form.append('image', receiptFile)
      const res = await apiClient.post<any>('/transactions/ocr', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      const data = res.data.data
      if (data.amount) setValue('amount', Number(data.amount))
      if (data.date) setValue('date', data.date)
      if (data.description) setValue('description', data.description)
      setOcrMessage('✅ OCR 인식 완료! 값을 확인 후 수정하세요.')
    } catch (e: any) {
      setOcrMessage('❌ ' + (e.response?.data?.message || 'OCR 인식에 실패했습니다'))
    } finally {
      setOcrLoading(false)
    }
  }

  const toast = useToastStore()

  const onSubmit = async (data: FormData) => {
    setServerError('')
    try {
      const payload = {
        ...data,
        categoryId: data.categoryId || undefined,
        toAccountId: data.type === 'TRANSFER' ? data.toAccountId : undefined
      }
      let savedId: string
      if (isEdit) {
        const tx = await transactionAPI.update(id, payload)
        savedId = (tx as any).id ?? id
        toast.success('거래가 수정되었습니다')
      } else {
        const tx = await transactionAPI.create(payload)
        savedId = (tx as any).id
        toast.success('거래가 추가되었습니다')
      }
      if (receiptFile && savedId) {
        await transactionAPI.uploadReceipt(savedId, receiptFile)
      }
      navigate('/transactions')
    } catch (e: any) {
      setServerError(e.response?.data?.message || '처리에 실패했습니다')
    }
  }

  const expenseCategories = categories.filter(c => c.type === 'EXPENSE')
  const incomeCategories = categories.filter(c => c.type === 'INCOME')
  const filteredCategories = selectedType === 'INCOME' ? incomeCategories : expenseCategories

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600">←</button>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{isEdit ? '거래 수정' : '거래 추가'}</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">

        {serverError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{serverError}</div>
        )}

        {/* 거래 유형 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">거래 유형</label>
          <div className="grid grid-cols-3 gap-2">
            {typeOptions.map(t => (
              <button key={t.value} type="button"
                onClick={() => setValue('type', t.value as 'INCOME' | 'EXPENSE' | 'TRANSFER')}
                className={`py-2 rounded-lg border text-sm font-medium transition-colors ${
                  selectedType === t.value ? t.color : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 금액 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">금액 (원)</label>
          <input {...register('amount', { valueAsNumber: true })} type="number" min={1} placeholder="0"
            className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
          {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
        </div>

        {/* 날짜 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">날짜</label>
          <input {...register('date')} type="date"
            className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
        </div>

        {/* 계좌 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {selectedType === 'TRANSFER' ? '출금 계좌' : '계좌'}
          </label>
          <select {...register('accountId')}
            className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
            <option value="">계좌 선택</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          {errors.accountId && <p className="text-red-500 text-xs mt-1">{errors.accountId.message}</p>}
        </div>

        {/* 이체 대상 계좌 */}
        {selectedType === 'TRANSFER' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">입금 계좌</label>
            <select {...register('toAccountId')}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
              <option value="">계좌 선택</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        )}

        {/* 카테고리 */}
        {selectedType !== 'TRANSFER' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">카테고리</label>
            <select {...register('categoryId')}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
              <option value="">카테고리 선택 (선택)</option>
              {filteredCategories.map(c => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* 메모 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">메모 (선택)</label>
          <input {...register('description')} placeholder="거래 메모"
            className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
        </div>

        {/* 영수증 이미지 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">영수증 (선택)</label>

          {/* 기존 영수증 */}
          {existingReceiptUrl && !receiptPreview && (
            <div className="mb-2">
              <img src={`http://localhost:4000${existingReceiptUrl}`} alt="기존 영수증"
                className="w-full max-h-48 object-contain rounded-lg border border-gray-200" />
              <p className="text-xs text-gray-400 mt-1">새 파일을 선택하면 교체됩니다</p>
            </div>
          )}

          {/* 새 영수증 미리보기 */}
          {receiptPreview && (
            <div className="mb-2 relative">
              <img src={receiptPreview} alt="영수증 미리보기"
                className="w-full max-h-48 object-contain rounded-lg border border-gray-200" />
              <button type="button" onClick={() => { setReceiptFile(null); setReceiptPreview(null) }}
                className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600">
                ×
              </button>
            </div>
          )}

          <label className="flex items-center justify-center gap-2 w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
            <span className="text-2xl">📷</span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {receiptFile ? receiptFile.name : 'jpg, png, webp · 최대 5MB'}
            </span>
            <input type="file" accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange} className="hidden" />
          </label>

          {/* OCR 버튼 */}
          {receiptFile && (
            <div className="mt-2">
              <button type="button" onClick={handleOcr} disabled={ocrLoading}
                className="w-full py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors">
                {ocrLoading
                  ? <><span className="animate-spin">⟳</span> AI 인식 중...</>
                  : <><span>🔍</span> AI 영수증 자동 인식</>
                }
              </button>
              {ocrMessage && (
                <p className={`text-xs mt-1.5 ${ocrMessage.startsWith('✅') ? 'text-green-600' : 'text-red-500'}`}>
                  {ocrMessage}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)}
            className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
            취소
          </button>
          <button type="submit" disabled={isSubmitting}
            className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
            {isSubmitting ? '처리 중...' : isEdit ? '수정' : '추가'}
          </button>
        </div>
      </form>
    </div>
  )
}
