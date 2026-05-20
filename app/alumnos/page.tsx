'use client'
import { useEffect, useState, useCallback } from 'react'
import AppLayout from '@/components/AppLayout'
import ConfirmDialog from '@/components/ConfirmDialog'
import Toast from '@/components/Toast'
import { createClient } from '@/lib/supabase/client'
import type { Student } from '@/lib/types'
import { Plus, Search, Pencil, Trash2, X, Save } from 'lucide-react'

const VACIO: Omit<Student, 'id' | 'created_at'> = {
  nombre_alumno: '', apellido_alumno: '',
  nombre_apoderado: '', telefono_apoderado: '',
  direccion_recogida: '', direccion_destino: '',
  van_asignada: 1, tarifa_mensual: 0, activo: true,
}

function formatCLP(n: number) {
  return '$' + n.toLocaleString('es-CL')
}

export default function AlumnosPage() {
  const supabase = createClient()
  const [alumnos, setAlumnos] = useState<Student[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [modal, setModal] = useState<'crear' | 'editar' | null>(null)
  const [form, setForm] = useState(VACIO)
  const [editId, setEditId] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('students').select('*').order('apellido_alumno')
    setAlumnos(data || [])
  }, [])

  useEffect(() => { load() }, [load])

  const filtrados = alumnos.filter(a =>
    `${a.nombre_alumno} ${a.apellido_alumno}`.toLowerCase().includes(busqueda.toLowerCase())
  )

  function abrirCrear() {
    setForm(VACIO)
    setEditId(null)
    setModal('crear')
  }

  function abrirEditar(a: Student) {
    setForm({
      nombre_alumno: a.nombre_alumno, apellido_alumno: a.apellido_alumno,
      nombre_apoderado: a.nombre_apoderado, telefono_apoderado: a.telefono_apoderado,
      direccion_recogida: a.direccion_recogida, direccion_destino: a.direccion_destino,
      van_asignada: a.van_asignada, tarifa_mensual: a.tarifa_mensual, activo: a.activo,
    })
    setEditId(a.id)
    setModal('editar')
  }

  async function guardar() {
    setLoading(true)
    let error
    if (modal === 'crear') {
      ;({ error } = await supabase.from('students').insert(form))
    } else {
      ;({ error } = await supabase.from('students').update(form).eq('id', editId!))
    }
    if (error) {
      setToast({ msg: 'Error al guardar. Intente nuevamente.', tipo: 'error' })
    } else {
      setToast({ msg: modal === 'crear' ? 'Alumno creado correctamente.' : 'Alumno actualizado correctamente.', tipo: 'exito' })
      setModal(null)
      await load()
    }
    setLoading(false)
  }

  async function eliminar(id: string) {
    const { error } = await supabase.from('students').delete().eq('id', id)
    if (error) {
      setToast({ msg: 'Error al eliminar.', tipo: 'error' })
    } else {
      setToast({ msg: 'Alumno eliminado.', tipo: 'exito' })
      await load()
    }
    setConfirmar(null)
  }

  const campo = (label: string, key: keyof typeof VACIO, type = 'text') => (
    <div>
      <label className="block text-base font-semibold text-slate-700 mb-1">{label}</label>
      <input
        type={type}
        value={form[key] as string}
        onChange={e => setForm(f => ({ ...f, [key]: type === 'number' ? Number(e.target.value) : e.target.value }))}
        className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
      />
    </div>
  )

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">Alumnos</h1>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-2 bg-blue-700 text-white px-6 py-3 rounded-xl text-lg font-semibold hover:bg-blue-800 transition-colors"
          >
            <Plus size={22} /> Agregar Alumno
          </button>
        </div>

        <div className="relative">
          <Search size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            className="w-full pl-12 pr-4 py-4 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Alumno', 'Apoderado', 'Teléfono', 'Van', 'Tarifa', 'Estado', 'Acciones'].map(h => (
                  <th key={h} className="px-5 py-4 text-left text-base font-bold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-lg text-slate-400">No hay alumnos registrados.</td></tr>
              ) : filtrados.map(a => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-lg font-semibold text-slate-900">
                    {a.nombre_alumno} {a.apellido_alumno}
                  </td>
                  <td className="px-5 py-4 text-base text-slate-600">{a.nombre_apoderado}</td>
                  <td className="px-5 py-4 text-base text-slate-600">{a.telefono_apoderado}</td>
                  <td className="px-5 py-4 text-base font-bold text-blue-700">Van {a.van_asignada}</td>
                  <td className="px-5 py-4 text-base text-slate-700">{formatCLP(a.tarifa_mensual)}</td>
                  <td className="px-5 py-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${a.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {a.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <button onClick={() => abrirEditar(a)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="Editar">
                        <Pencil size={20} />
                      </button>
                      <button onClick={() => setConfirmar(a.id)} className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors" title="Eliminar">
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">{modal === 'crear' ? 'Agregar Alumno' : 'Editar Alumno'}</h2>
              <button onClick={() => setModal(null)} className="p-2 hover:bg-slate-100 rounded-xl"><X size={24} /></button>
            </div>
            <div className="grid grid-cols-2 gap-5">
              {campo('Nombre del alumno', 'nombre_alumno')}
              {campo('Apellido del alumno', 'apellido_alumno')}
              {campo('Nombre del apoderado', 'nombre_apoderado')}
              {campo('Teléfono apoderado (56XXXXXXXXX)', 'telefono_apoderado')}
              {campo('Dirección de recogida', 'direccion_recogida')}
              {campo('Dirección destino (colegio)', 'direccion_destino')}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1">Van asignada</label>
                <select
                  value={form.van_asignada}
                  onChange={e => setForm(f => ({ ...f, van_asignada: Number(e.target.value) }))}
                  className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                >
                  {[1,2,3,4,5].map(v => <option key={v} value={v}>Van {v}</option>)}
                </select>
              </div>
              {campo('Tarifa mensual (CLP)', 'tarifa_mensual', 'number')}
              <div className="col-span-2 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="activo"
                  checked={form.activo}
                  onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}
                  className="w-6 h-6 cursor-pointer"
                />
                <label htmlFor="activo" className="text-lg font-semibold text-slate-700 cursor-pointer">Alumno activo</label>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={() => setModal(null)} className="flex-1 py-4 text-lg font-semibold border-2 border-slate-300 rounded-xl hover:bg-slate-100">
                Cancelar
              </button>
              <button
                onClick={guardar}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 py-4 text-lg font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800 disabled:opacity-50"
              >
                <Save size={22} />
                {loading ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmar && (
        <ConfirmDialog
          mensaje="Esta acción eliminará al alumno y todos sus datos. No se puede deshacer."
          onConfirm={() => eliminar(confirmar)}
          onCancel={() => setConfirmar(null)}
        />
      )}

      {toast && <Toast mensaje={toast.msg} tipo={toast.tipo} onClose={() => setToast(null)} />}
    </AppLayout>
  )
}
