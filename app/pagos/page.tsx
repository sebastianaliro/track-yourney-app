'use client'
import { useEffect, useState, useCallback } from 'react'
import AppLayout from '@/components/AppLayout'
import Toast from '@/components/Toast'
import { createClient } from '@/lib/supabase/client'
import type { Payment, Student } from '@/lib/types'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { MessageCircle, CheckCircle, RefreshCw, Filter } from 'lucide-react'

function formatCLP(n: number) {
  return '$' + n.toLocaleString('es-CL')
}

function mesLabel(mes: string) {
  const [y, m] = mes.split('-')
  return format(new Date(parseInt(y), parseInt(m) - 1, 1), 'MMMM yyyy', { locale: es })
}

function whatsappLink(tel: string, msg: string) {
  const num = tel.replace(/\D/g, '')
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
}

function estadoBadge(estado: string) {
  if (estado === 'pagado') return 'bg-green-100 text-green-800 border border-green-300'
  if (estado === 'atrasado') return 'bg-red-100 text-red-800 border border-red-300'
  return 'bg-yellow-100 text-yellow-800 border border-yellow-300'
}

function estadoLabel(estado: string) {
  if (estado === 'pagado') return '✅ Pagado'
  if (estado === 'atrasado') return '🔴 Atrasado'
  return '🟡 Pendiente'
}

export default function PagosPage() {
  const supabase = createClient()
  const [pagos, setPagos] = useState<(Payment & { students: Student })[]>([])
  const [filtroMes, setFiltroMes] = useState(format(new Date(), 'yyyy-MM'))
  const [filtroVan, setFiltroVan] = useState('todas')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null)
  const [loading, setLoading] = useState(false)

  const meses = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + i, 1)
    return format(d, 'yyyy-MM')
  })

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('payments')
      .select('*, students(*)')
      .eq('mes', filtroMes)
      .order('created_at')
    setPagos((data as any) || [])
  }, [filtroMes])

  useEffect(() => { load() }, [load])

  const filtrados = pagos.filter(p => {
    if (filtroVan !== 'todas' && p.students?.van_asignada !== Number(filtroVan)) return false
    if (filtroEstado !== 'todos' && p.estado !== filtroEstado) return false
    return true
  })

  const totalEsperado = filtrados.reduce((s, p) => s + p.monto, 0)
  const totalRecaudado = filtrados.filter(p => p.estado === 'pagado').reduce((s, p) => s + p.monto, 0)

  async function generarPagos() {
    setLoading(true)
    const { data: alumnos } = await supabase.from('students').select('*').eq('activo', true)
    if (!alumnos) { setLoading(false); return }
    const inserts = alumnos.map(a => ({
      student_id: a.id, mes: filtroMes, monto: a.tarifa_mensual, estado: 'pendiente',
    }))
    const { error } = await supabase.from('payments').upsert(inserts, { onConflict: 'student_id,mes', ignoreDuplicates: true })
    if (error) {
      setToast({ msg: 'Error al generar pagos.', tipo: 'error' })
    } else {
      setToast({ msg: 'Pagos generados correctamente.', tipo: 'exito' })
      await load()
    }
    setLoading(false)
  }

  async function registrarPago(id: string) {
    const { error } = await supabase.from('payments').update({
      estado: 'pagado', fecha_pago: format(new Date(), 'yyyy-MM-dd'),
    }).eq('id', id)
    if (error) {
      setToast({ msg: 'Error al registrar el pago.', tipo: 'error' })
    } else {
      setToast({ msg: 'Pago registrado correctamente.', tipo: 'exito' })
      await load()
    }
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="text-3xl font-bold text-slate-900">Pagos</h1>
          <button
            onClick={generarPagos}
            disabled={loading}
            className="flex items-center gap-2 bg-blue-700 text-white px-6 py-3 rounded-xl text-lg font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw size={22} />
            {loading ? 'Generando...' : 'Generar Pagos del Mes'}
          </button>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap gap-4 items-center">
          <Filter size={22} className="text-slate-500" />
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Mes</label>
            <select
              value={filtroMes}
              onChange={e => setFiltroMes(e.target.value)}
              className="px-4 py-2 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
            >
              {meses.map(m => <option key={m} value={m}>{mesLabel(m)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Van</label>
            <select
              value={filtroVan}
              onChange={e => setFiltroVan(e.target.value)}
              className="px-4 py-2 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
            >
              <option value="todas">Todas las vans</option>
              {[1,2,3,4,5].map(v => <option key={v} value={v}>Van {v}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Estado</label>
            <select
              value={filtroEstado}
              onChange={e => setFiltroEstado(e.target.value)}
              className="px-4 py-2 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
            >
              <option value="todos">Todos</option>
              <option value="pagado">Pagados</option>
              <option value="pendiente">Pendientes</option>
              <option value="atrasado">Atrasados</option>
            </select>
          </div>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Recaudado', value: formatCLP(totalRecaudado), color: 'bg-green-50 border-green-200 text-green-800' },
            { label: 'Pendiente', value: formatCLP(totalEsperado - totalRecaudado), color: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
            { label: 'Total esperado', value: formatCLP(totalEsperado), color: 'bg-blue-50 border-blue-200 text-blue-800' },
          ].map(({ label, value, color }) => (
            <div key={label} className={`rounded-2xl border p-5 ${color}`}>
              <p className="text-base font-semibold">{label}</p>
              <p className="text-2xl font-bold mt-1">{value}</p>
            </div>
          ))}
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Alumno', 'Van', 'Monto', 'Estado', 'Fecha Pago', 'Acciones'].map(h => (
                  <th key={h} className="px-5 py-4 text-left text-base font-bold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-lg text-slate-400">No hay pagos para este período.</td></tr>
              ) : filtrados.map(p => (
                <tr key={p.id} className={`hover:bg-slate-50 ${p.estado === 'atrasado' ? 'bg-red-50' : p.estado === 'pagado' ? 'bg-green-50/30' : ''}`}>
                  <td className="px-5 py-4">
                    <p className="text-lg font-semibold text-slate-900">
                      {p.students?.nombre_alumno} {p.students?.apellido_alumno}
                    </p>
                    <p className="text-sm text-slate-500">{p.students?.nombre_apoderado}</p>
                  </td>
                  <td className="px-5 py-4 text-base font-bold text-blue-700">Van {p.students?.van_asignada}</td>
                  <td className="px-5 py-4 text-base font-bold text-slate-900">{formatCLP(p.monto)}</td>
                  <td className="px-5 py-4">
                    <span className={`px-3 py-1 rounded-full text-base font-semibold ${estadoBadge(p.estado)}`}>
                      {estadoLabel(p.estado)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-base text-slate-600">
                    {p.fecha_pago ? format(new Date(p.fecha_pago), 'dd/MM/yyyy') : '—'}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2 flex-wrap">
                      {p.estado !== 'pagado' && (
                        <button
                          onClick={() => registrarPago(p.id)}
                          className="flex items-center gap-1 bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors"
                        >
                          <CheckCircle size={16} /> Marcar pagado
                        </button>
                      )}
                      {p.estado !== 'pagado' && (
                        <a
                          href={whatsappLink(
                            p.students?.telefono_apoderado || '',
                            `Hola ${p.students?.nombre_apoderado}, le recordamos que el pago de ${mesLabel(p.mes)} de ${p.students?.nombre_alumno} ${p.students?.apellido_alumno} por ${formatCLP(p.monto)} está pendiente. Muchas gracias.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors"
                        >
                          <MessageCircle size={16} /> WhatsApp
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <Toast mensaje={toast.msg} tipo={toast.tipo} onClose={() => setToast(null)} />}
    </AppLayout>
  )
}
