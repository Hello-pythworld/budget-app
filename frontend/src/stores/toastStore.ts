import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  message: string
}

interface ToastStore {
  toasts: Toast[]
  show: (message: string, type?: ToastType) => void
  success: (message: string) => void
  error: (message: string) => void
  warning: (message: string) => void
  info: (message: string) => void
  remove: (id: string) => void
}

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],

  show: (message, type = 'info') => {
    const id = Date.now().toString()
    set(s => ({ toasts: [...s.toasts, { id, type, message }] }))
    setTimeout(() => get().remove(id), 3000)
  },

  success: (message) => get().show(message, 'success'),
  error: (message) => get().show(message, 'error'),
  warning: (message) => get().show(message, 'warning'),
  info: (message) => get().show(message, 'info'),

  remove: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
}))
