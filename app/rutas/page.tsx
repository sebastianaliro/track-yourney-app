'use client'
import { useEffect, useState, useCallback } from 'react'
import AppLayout from '@/components/AppLayout'
import Toast from '@/components/Toast'
import { createClient } from '@/lib/supabase/client'
import type { Route, Student, Driver, Parada } from '@/lib/types'
import { format, startOfWeek, addDays, subDays, addWeeks, subWeeks } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  ChevronLeft, ChevronRight, X, Save, ArrowUp, ArrowDown,
  UserPlus, MessageCircle, Copy, Search
} from 'lucide-react'

function formatFecha(f: string) {
  const [y, m, d] = f.split('-').map(Number)
  return format(new Date(y, m - 1, d), "d 'de' MMMM 'de' yyyy", { locale: es })
}

function diasSemana(base: Date) {
  const lunes = startOfWeek(base, { weekStartsOn: 1 })
  return Array.from({ length: 5 }, (_, i) => format(addDays(lunes, i), 'yyyy-MM-dd'))
}

export default function RutasPage() {
  const supabase = createClient()
  const [semanaBase, setSemanaBase] = useState(new Date())
  const dias = diasSemana(semanaBase)

  const [rutas, setRutas] = useState<Record<string, Record<number, Route>>>({})
  const [alumnos, setAlumnos] = useState<Student[]>([])
  const [choferes, setChoferes] = useState<Driver[]>([])
  const [modalKey, setModalKey] = useState<{ fecha: string; van: number } | null>(null)
  const [paradas, setParadas] = useState<(Parada & { student?: Student })[]>([])
  const [choferSeleccionado, setChoferSeleccionado] = useState<string>('')
  const [busquedaExtra, setBusquedaExtra] = useState('')
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    const [{ data: r }, { data: a }, { data: d }] = await Promise.all([
      supabase.from('routes').select('*, drivers(*)').in('fecha', dias),
      supabase.from('students').select('*').eq('activo', true).order('apellido_alumno'),
      supabase.from('drivers').select('*').eq('activo', true).order('apellido'),
    ])
    setAlumnos(a || [])
    setChoferes(d || [])
    const map: Record<string, Record<number, Route>> = {}
    for (const ruta of (r || [])) {
      if (!map[ruta.fecha]) map[ruta.fecha] = {}
      map[ruta.fecha][ruta.van_numero] = ruta
    }
    setRutas(map)
  }, [semanaBase])

  useEffect(() => { load() }, [load])

  function abrirEditor(fecha: string, van: number) {
    const ruta = rutas[fecha]?.[van]
    const alumnosVan = alumnos.filter(a => a.van_asignada === van)

    if (ruta) {
      const pp = ruta.paradas.map(p => ({
        ...p,
        student: alumnos.find(a => a.id === p.student_id),
      }))
      setParadas(pp)
      setChoferSeleccionado(ruta.driver_id || '')
    } else {
      const pp = alumnosVan.flatMap((a, i) => [
        { student_id: a.id, orden: i * 2, tipo: 'recogida' as const, student: a },
        { student_id: a.id, orden: i * 2 + 1, tipo: 'bajada' as const, student: a },
      ])
      setParadas(pp)
      const choferDefault = choferes.find(c => c.van_principal === van)
      setChoferSeleccionado(choferDefault?.id || '')
    }
    setModalKey({ fecha, van })
  }

  async function copiarDeAyer(fecha: string, van: number) {
    const ayer = format(subDays(new Date(fecha.replace(/-/g, '/')), 1), 'yyyy-MM-dd')
    const { data } = await supabase.from('routes').select('*').eq('fecha', ayer).eq('van_numero', van).single()
    if (data) {
      const pp = data.paradas.map((p: Parada) => ({
        ...p,
        ausente: false,
        student: alumnos.find(a => a.id === p.student_id),
      }))
      setParadas(pp)
      setChoferSeleccionado(data.driver_id || '')
      setToast({ msg: 'Ruta copiada del día anterior.', tipo: 'exito' })
    } else {
      setToast({ msg: 'No hay ruta del día anterior para copiar.', tipo: 'error' })
    }
  }

  async function guardarRuta() {
    if (!modalKey) return
    setLoading(true)
    const paradasClean = paradas.map(({ student, ...p }) => p)
    const payload = {
      fecha: modalKey.fecha,
      van_numero: modalKey.van,
      driver_id: choferSeleccionado || null,
      paradas: paradasClean,
    }
    const existente = rutas[modalKey.fecha]?.[modalKey.van]
    let error
    if (existente) {
      ;({ error } = await supabase.from('routes').update(payload).eq('id', existente.id))
    } else {
      ;({ error } = await supabase.from('routes').insert(payload))
    }
    if (error) {
      setToast({ msg: 'Error al guardar la ruta.', tipo: 'error' })
    } else {
      setToast({ msg: 'Ruta guardada correctamente.', tipo: 'exito' })
      setModalKey(null)
      await load()
    }
    setLoading(false)
  }

  function moverParada(i: number, dir: 'up' | 'down') {
    const pp = [...paradas]
    const j = dir === 'up' ? i - 1 : i + 1
    if (j < 0 || j >= pp.length) return
    ;[pp[i], pp[j]] = [pp[j], pp[i]]
    setParadas(pp)
  }

  function toggleAusente(i: number) {
    setParadas(pp => pp.map((p, idx) => idx === i ? { ...p, ausente: !p.ausente } : p))
  }

  function actualizarObservacion(i: number, obs: string) {
    setParadas(pp => pp.map((p, idx) => idx === i ? { ...p, observacion: obs } : p))
  }

  function agregarAlumnoExtra(alumno: Student) {
    const nuevas: (Parada & { student?: Student })[] = [
      { student_id: alumno.id, orden: paradas.length, tipo: 'recogida', student: alumno },
      { student_id: alumno.id, orden: paradas.length + 1, tipo: 'bajada', student: alumno },
    ]
    setParadas(pp => [...pp, ...nuevas])
    setBusquedaExtra('')
  }

  function enviarWhatsApp(fecha: string, van: number) {
    const ruta = rutas[fecha]?.[van]
    if (!ruta) return
    const chofer = choferes.find(c => c.id === ruta.driver_id)
    if (!chofer) { setToast({ msg: 'Asigne un chofer antes de enviar.', tipo: 'error' }); return }

    const recogidas = ruta.paradas
      .filter(p => p.tipo === 'recogida' && !p.ausente)
      .map((p, i) => {
        const a = alumnos.find(s => s.id === p.student_id)
        return `${i + 1}. ${a?.nombre_alumno} ${a?.apellido_alumno} - ${a?.direccion_recogida}`
      }).join('\n')

    const bajadas = ruta.paradas
      .filter(p => p.tipo === 'bajada' && !p.ausente)
      .map((p, i) => {
        const a = alumnos.find(s => s.id === p.student_id)
        return `${i + 1}. ${a?.nombre_alumno} ${a?.apellido_alumno} - ${a?.direccion_destino}`
      }).join('\n')

    const msg = `🚐 RUTA VAN ${van} - ${formatFecha(fecha)}\nChofer: ${chofer.nombre} ${chofer.apellido}\n\nRECOGIDAS:\n${recogidas || 'Ninguna'}\n\nBAJADAS:\n${bajadas || 'Ninguna'}`
    const tel = chofer.telefono.replace(/\D/g, '')
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const alumnosExtraFiltrados = busquedaExtra.length >= 2
    ? alumnos.filter(a =>
        `${a.nombre_alumno} ${a.apellido_alumno}`.toLowerCase().includes(busquedaExtra.toLowerCase()) &&
        !paradas.some(p => p.student_id === a.id)
      )
    : []

  const diasNombres = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']
  const vanes = [1, 2, 3, 4, 5]

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Cabecera semana */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">Rutas Semanales</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSemanaBase(d => subWeeks(d, 1))}
              className="p-3 border-2 border-slate-300 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <ChevronLeft size={24} />
            </button>
            <span className="text-lg font-semibold text-slate-700 min-w-48 text-center">
              {format(new Date(dias[0].replace(/-/g, '/')), 'd MMM', { locale: es })} –{' '}
              {format(new Date(dias[4].replace(/-/g, '/')), 'd MMM yyyy', { locale: es })}
            </span>
            <button
              onClick={() => setSemanaBase(d => addWeeks(d, 1))}
              className="p-3 border-2 border-slate-300 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>

        {/* Grilla */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-3 text-left text-base font-bold text-slate-600 w-20">Van</th>
                {dias.map((d, i) => {
                  const hoy = format(new Date(), 'yyyy-MM-dd') === d
                  return (
                    <th key={d} className={`p-3 text-center text-base font-bold ${hoy ? 'text-blue-700' : 'text-slate-600'}`}>
                      <div>{diasNombres[i]}</div>
                      <div className={`text-sm font-normal ${hoy ? 'text-blue-500' : 'text-slate-400'}`}>
                        {format(new Date(d.replace(/-/g, '/')), 'd/MM')}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {vanes.map(v => (
                <tr key={v} className="border-t border-slate-200">
                  <td className="p-3 text-center font-bold text-blue-700 text-lg">Van {v}</td>
                  {dias.map(d => {
                    const ruta = rutas[d]?.[v]
                    const chofer = ruta ? choferes.find(c => c.id === ruta.driver_id) : choferes.find(c => c.van_principal === v)
                    const activos = ruta?.paradas?.filter(p => !p.ausente && p.tipo === 'recogida').length ?? 0
                    return (
                      <td key={d} className="p-2">
                        <button
                          onClick={() => abrirEditor(d, v)}
                          className={`w-full rounded-xl p-3 text-left transition-colors border-2 ${
                            ruta
                              ? 'bg-blue-50 border-blue-200 hover:border-blue-400'
                              : 'bg-slate-50 border-slate-200 hover:border-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          {ruta ? (
                            <>
                              <p className="text-sm font-bold text-slate-800 truncate">
                                {chofer ? `${chofer.nombre} ${chofer.apellido}` : 'Sin chofer'}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">{activos} alumnos</p>
                            </>
                          ) : (
                            <p className="text-sm text-slate-400 text-center">+ Agregar</p>
                          )}
                        </button>
                        {ruta && (
                          <button
                            onClick={() => enviarWhatsApp(d, v)}
                            className="w-full mt-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors"
                          >
                            <MessageCircle size={14} /> WhatsApp
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal editor */}
      {modalKey && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Van {modalKey.van}</h2>
                <p className="text-base text-slate-500">{formatFecha(modalKey.fecha)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => copiarDeAyer(modalKey.fecha, modalKey.van)}
                  className="flex items-center gap-2 px-4 py-2 text-base font-semibold border-2 border-slate-300 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  <Copy size={18} /> Copiar de ayer
                </button>
                <button onClick={() => setModalKey(null)} className="p-2 hover:bg-slate-100 rounded-xl">
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Chofer */}
            <div className="px-6 pt-4">
              <label className="block text-base font-semibold text-slate-700 mb-1">Chofer asignado</label>
              <select
                value={choferSeleccionado}
                onChange={e => setChoferSeleccionado(e.target.value)}
                className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
              >
                <option value="">— Sin chofer —</option>
                {choferes.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre} {c.apellido}</option>
                ))}
              </select>
            </div>

            {/* Paradas */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
              <h3 className="text-base font-bold text-slate-700 mb-3">
                Paradas ({paradas.length})
              </h3>
              {paradas.map((p, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 p-3 rounded-xl border ${
                    p.ausente ? 'bg-slate-50 border-slate-200 opacity-60' :
                    p.tipo === 'recogida' ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <button onClick={() => moverParada(i, 'up')} disabled={i === 0} className="p-1 hover:bg-white rounded disabled:opacity-30">
                      <ArrowUp size={16} />
                    </button>
                    <button onClick={() => moverParada(i, 'down')} disabled={i === paradas.length - 1} className="p-1 hover:bg-white rounded disabled:opacity-30">
                      <ArrowDown size={16} />
                    </button>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.tipo === 'recogida' ? 'bg-green-200 text-green-800' : 'bg-orange-200 text-orange-800'}`}>
                        {p.tipo === 'recogida' ? '⬆ Recogida' : '⬇ Bajada'}
                      </span>
                      <span className="text-base font-semibold text-slate-800">
                        {p.student?.nombre_alumno} {p.student?.apellido_alumno}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {p.tipo === 'recogida' ? p.student?.direccion_recogida : p.student?.direccion_destino}
                    </p>
                    <input
                      type="text"
                      placeholder="Observación (opcional)"
                      value={p.observacion || ''}
                      onChange={e => actualizarObservacion(i, e.target.value)}
                      className="mt-1 w-full px-2 py-1 text-sm border border-slate-300 rounded-lg focus:outline-none"
                    />
                  </div>
                  <label className="flex items-center gap-1 cursor-pointer shrink-0 mt-1">
                    <input
                      type="checkbox"
                      checked={!!p.ausente}
                      onChange={() => toggleAusente(i)}
                      className="w-5 h-5"
                    />
                    <span className="text-sm text-slate-600">Ausente</span>
                  </label>
                </div>
              ))}

              {/* Agregar alumno extra */}
              <div className="mt-4 border-t border-slate-200 pt-4">
                <h4 className="text-base font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <UserPlus size={18} /> Agregar alumno extra
                </h4>
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar alumno por nombre..."
                    value={busquedaExtra}
                    onChange={e => setBusquedaExtra(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-base border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                  />
                </div>
                {alumnosExtraFiltrados.length > 0 && (
                  <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden">
                    {alumnosExtraFiltrados.map(a => (
                      <button
                        key={a.id}
                        onClick={() => agregarAlumnoExtra(a)}
                        className="w-full text-left px-4 py-3 text-base hover:bg-blue-50 border-b border-slate-100 last:border-0"
                      >
                        <span className="font-semibold">{a.nombre_alumno} {a.apellido_alumno}</span>
                        <span className="text-slate-400 ml-2">Van {a.van_asignada}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-slate-200 flex gap-3">
              <button onClick={() => setModalKey(null)} className="flex-1 py-4 text-lg font-semibold border-2 border-slate-300 rounded-xl hover:bg-slate-100">
                Cancelar
              </button>
              <button
                onClick={guardarRuta}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 py-4 text-lg font-semibold bg-blue-700 text-white rounded-xl hover:bg-blue-800 disabled:opacity-50"
              >
                <Save size={22} />
                {loading ? 'Guardando...' : 'Guardar Ruta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast mensaje={toast.msg} tipo={toast.tipo} onClose={() => setToast(null)} />}
    </AppLayout>
  )
}
