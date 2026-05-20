'use client'
import { useEffect, useState, useCallback } from 'react'
import AppLayout from '@/components/AppLayout'
import ConfirmDialog from '@/components/ConfirmDialog'
import Toast from '@/components/Toast'
import { createClient } from '@/lib/supabase/client'
import type { Driver } from '@/lib/types'
import { Plus, Pencil, Trash2, X, Save } from 'lucide-react'

const VACIO: Omit<Driver, 'id' | 'created_at'> = {
  nombre: '', apellido: '', telefono: '', van_principal: 1, activo: true,
}

export default function ChoferesPage() {
  const supabase = createClient()
  const [choferes, setChoferes] = useState<Driver[]>([])
  const [modal, setModal] = useState<'crear' | 'editar' | null>(null)
  const [form, setForm] = useState(VACIO)
  const [editId, setEditId] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('drivers').select('*').order('apellido')
    setChoferes(data || [])
  }, [])

  useEffect(() => { load() }, [load])

  function abrirCrear() { setForm(VACIO); setEditId(null); setModal('crear') }

  function abrirEditar(d: Driver) {
    setForm({ nombre: d.nombre, apellido: d.apellido, telefono: d.telefono, van_principal: d.van_principal, activo: d.activo })
    setEditId(d.id)
    setModal('editar')
  }

  async function guardar() {
    setLoading(true)
    let error
    if (modal === 'crear') {
      ;({ error } = await supabase.from('drivers').insert(form))
    } else {
      ;({ error } = await supabase.from('drivers').update(form).eq('id', editId!))
    }
    if (error) {
      setToast({ msg: 'Error al guardar.', tipo: 'error' })
    } else {
      setToast({ msg: modal === 'crear' ? 'Chofer agregado.' : 'Chofer actualizado.', tipo: 'exito' })
      setModal(null)
      await load()
    }
    setLoading(false)
  }

  async function eliminar(id: string) {
    const { error } = await supabase.from('drivers').delete().eq('id', id)
    if (error) {
      setToast({ msg: 'Error al eliminar.', tipo: 'error' })
    } else {
      setToast({ msg: 'Chofer eliminado.', tipo: 'exito' })
      await load()
    }
    setConfirmar(null)
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">Choferes</h1>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-2 bg-blue-700 text-white px-6 py-3 rounded-xl text-lg font-semibold hover:bg-blue-800 transition-colors"
          >
            <Plus size={22} /> Agregar Chofer
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Nombre', 'Teléfono', 'Van Principal', 'Estado', 'Acciones'].map(h => (
                  <th key={h} className="px-5 py-4 text-left text-base font-bold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {choferes.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-lg text-slate-400">No hay choferes registrados.</td></tr>
              ) : choferes.map(d => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-lg font-semibold text-slate-900">{d.nombre} {d.apellido}</td>
                  <td className="px-5 py-4 text-base text-slate-600">{d.telefono}</td>
                  <td className="px-5 py-4 text-base font-bold text-blue-700">Van {d.van_principal}</td>
                  <td className="px-5 py-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${d.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {d.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <button onClick={() => abrirEditar(d)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg" title="Editar">
                        <Pencil size={20} />
                      </button>
                      <button onClick={() => setConfirmar(d.id)} className="p-2 text-red-600 hover:bg-red-100 rounded-lg" title="Eliminar">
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

      {modal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">{modal === 'crear' ? 'Agregar Chofer' : 'Editar Chofer'}</h2>
              <button onClick={() => setModal(null)} className="p-2 hover:bg-slate-100 rounded-xl"><X size={24} /></button>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Nombre', key: 'nombre' },
                { label: 'Apellido', key: 'apellido' },
                { label: 'Teléfono (56XXXXXXXXX)', key: 'telefono' },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="block text-base font-semibold text-slate-700 mb-1">{label}</label>
                  <input
                    type="text"
                    value={(form as any)[key]}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1">Van principal</label>
                <select
                  value={form.van_principal}
                  onChange={e => setForm(f => ({ ...f, van_principal: Number(e.target.value) }))}
                  className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                >
                  {[1,2,3,4,5].map(v => <option key={v} value={v}>Van {v}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="activo-chofer"
                  checked={form.activo}
                  onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}
                  className="w-6 h-6 cursor-pointer"
                />
                <label htmlFor="activo-chofer" className="text-lg font-semibold text-slate-700 cursor-pointer">Chofer activo</label>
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
          mensaje="¿Eliminar este chofer del sistema?"
          onConfirm={() => eliminar(confirmar)}
          onCancel={() => setConfirmar(null)}
        />
      )}

      {toast && <Toast mensaje={toast.msg} tipo={toast.tipo} onClose={() => setToast(null)} />}
    </AppLayout>
  )
}
