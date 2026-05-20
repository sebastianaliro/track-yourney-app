'use client'
import { useEffect } from 'react'
import { CheckCircle, XCircle, X } from 'lucide-react'

interface Props {
  mensaje: string
  tipo: 'exito' | 'error'
  onClose: () => void
}

export default function Toast({ mensaje, tipo, onClose }: Props) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl text-white text-lg font-medium max-w-sm ${
      tipo === 'exito' ? 'bg-green-600' : 'bg-red-600'
    }`}>
      {tipo === 'exito' ? <CheckCircle size={24} /> : <XCircle size={24} />}
      <span className="flex-1">{mensaje}</span>
      <button onClick={onClose} className="ml-2 hover:opacity-70">
        <X size={20} />
      </button>
    </div>
  )
}
