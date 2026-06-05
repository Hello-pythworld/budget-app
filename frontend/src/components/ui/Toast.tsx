import { useToastStore, ToastType } from '../../stores/toastStore'

const config: Record<ToastType, { icon: string; bg: string; text: string; border: string }> = {
  success: { icon: '✅', bg: 'bg-green-50 dark:bg-green-900/40', text: 'text-green-800 dark:text-green-300', border: 'border-green-200 dark:border-green-700' },
  error:   { icon: '❌', bg: 'bg-red-50 dark:bg-red-900/40',   text: 'text-red-800 dark:text-red-300',   border: 'border-red-200 dark:border-red-700'   },
  warning: { icon: '⚠️', bg: 'bg-yellow-50 dark:bg-yellow-900/40', text: 'text-yellow-800 dark:text-yellow-300', border: 'border-yellow-200 dark:border-yellow-700' },
  info:    { icon: 'ℹ️', bg: 'bg-blue-50 dark:bg-blue-900/40',  text: 'text-blue-800 dark:text-blue-300',  border: 'border-blue-200 dark:border-blue-700'  },
}

export default function ToastContainer() {
  const { toasts, remove } = useToastStore()

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full">
      {toasts.map(toast => {
        const c = config[toast.type]
        return (
          <div key={toast.id}
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg ${c.bg} ${c.border} animate-slide-in`}>
            <span className="text-lg shrink-0">{c.icon}</span>
            <p className={`text-sm font-medium flex-1 ${c.text}`}>{toast.message}</p>
            <button onClick={() => remove(toast.id)}
              className={`text-lg leading-none ${c.text} opacity-60 hover:opacity-100`}>×</button>
          </div>
        )
      })}
    </div>
  )
}
