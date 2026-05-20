'use client'
import { AlertTriangle } from 'lucide-react'

interface Props {
  mensaje: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({ mensaje, onConfirm, onCancel }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        <div className="flex items-center gap-4 mb-6">
          <div className="bg-red-100 p-3 rounded-full">
            <AlertTriangle size={32} className="text-red-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">¿Estás seguro?</h2>
            <p className="text-lg text-slate-600 mt-1">{mensaje}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 text-lg font-semibold border-2 border-slate-300 rounded-xl hover:bg-slate-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-6 py-3 text-lg font-semibold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
          >
            Sí, eliminar
          </button>
        </div>
      </div>
    </div>
  )
}
