import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import apiClient from '../api/authAPI'
import { accountAPI } from '../api/accountAPI'
import { Account } from '../types'

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')

interface CsvRow {
  date: string
  amount: number
  type: 'INCOME' | 'EXPENSE'
  description: string
}

export default function CsvImportPage() {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountId, setAccountId] = useState('')
  const [step, setStep] = useState<'upload' | 'preview' | 'done'>('upload')
  const [rows, setRows] = useState<CsvRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ imported: number; total: number } | null>(null)

  useEffect(() => { accountAPI.getAll().then(setAccounts) }, [])

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !accountId) { setError('계좌를 먼저 선택하세요'); return }
    setLoading(true); setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await apiClient.post<any>('/transactions/import/preview', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setRows(res.data.data)
      setStep('preview')
    } catch (e: any) {
      setError(e.response?.data?.message || 'CSV 파싱에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async () => {
    setLoading(true); setError('')
    try {
      const res = await apiClient.post<any>('/transactions/import/confirm', { accountId, rows })
      setResult(res.data.data)
      setStep('done')
    } catch (e: any) {
      setError(e.response?.data?.message || '가져오기에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const removeRow = (idx: number) => setRows(rows.filter((_, i) => i !== idx))

  const toggleType = (idx: number) =>
    setRows(rows.map((r, i) => i === idx ? { ...r, type: r.type === 'INCOME' ? 'EXPENSE' : 'INCOME' } : r))

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">←</button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">CSV 명세서 가져오기</h1>
          <p className="text-sm text-gray-500 mt-0.5">카드·은행 명세서 CSV 파일을 가져옵니다</p>
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

      {/* 단계 표시 */}
      <div className="flex items-center gap-2 mb-6">
        {['업로드', '미리보기', '완료'].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
              i === ['upload','preview','done'].indexOf(step) ? 'bg-blue-600 text-white'
              : i < ['upload','preview','done'].indexOf(step) ? 'bg-green-500 text-white'
              : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}>
              {i < ['upload','preview','done'].indexOf(step) ? '✓' : i + 1}
            </div>
            <span className="text-sm text-gray-600 dark:text-gray-400">{s}</span>
            {i < 2 && <span className="text-gray-300 dark:text-gray-600">›</span>}
          </div>
        ))}
      </div>

      {step === 'upload' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">가져올 계좌 선택</label>
            <select value={accountId} onChange={e => setAccountId(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">계좌 선택</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          <label className={`flex flex-col items-center justify-center gap-3 w-full py-10 border-2 border-dashed rounded-xl transition-colors ${
            accountId ? 'border-blue-300 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer' : 'border-gray-200 dark:border-gray-700 opacity-50 cursor-not-allowed'
          }`}>
            <span className="text-4xl">📄</span>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">CSV 파일을 선택하세요</p>
              <p className="text-xs text-gray-400 mt-1">국내 카드사/은행 명세서 CSV 지원 (EUC-KR, UTF-8)</p>
            </div>
            {loading && <span className="text-sm text-blue-500 animate-pulse">파싱 중...</span>}
            <input type="file" accept=".csv" onChange={handleFile} disabled={!accountId || loading} className="hidden" />
          </label>

          <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">💡 지원 형식</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">헤더에 <b>날짜</b>, <b>금액</b>, <b>내용</b> 컬럼이 있으면 자동 인식됩니다.</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">예: 날짜, 거래금액, 적요 / date, amount, description</p>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">{rows.length}건 감지 · 불필요한 항목은 삭제하세요</p>
            <div className="flex gap-2">
              <button onClick={() => setStep('upload')} className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400">다시 선택</button>
              <button onClick={handleConfirm} disabled={loading || rows.length === 0}
                className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
                {loading ? '저장 중...' : `${rows.length}건 가져오기`}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">날짜</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">내용</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">유형</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400">금액</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400">삭제</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">{row.date}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 max-w-[200px] truncate">{row.description}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleType(idx)}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${row.type === 'INCOME' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                        {row.type === 'INCOME' ? '수입' : '지출'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      <span className={row.type === 'INCOME' ? 'text-blue-600' : 'text-red-500'}>
                        {row.type === 'INCOME' ? '+' : '-'}{fmt(Number(row.amount))}원
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => removeRow(idx)} className="text-gray-300 hover:text-red-500 text-lg leading-none">×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {step === 'done' && result && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">가져오기 완료!</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            총 {result.total}건 중 <span className="text-blue-600 font-bold">{result.imported}건</span> 가져왔습니다
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/transactions')}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              거래 내역 보기
            </button>
            <button onClick={() => { setStep('upload'); setRows([]); setResult(null) }}
              className="px-6 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">
              다시 가져오기
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
