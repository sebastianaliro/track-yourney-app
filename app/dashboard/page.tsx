'use client'
import { useEffect, useState } from 'react'
import AppLayout from '@/components/AppLayout'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Users, CreditCard, MapPin, Truck, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import type { Payment, Student, Route, Driver } from '@/lib/types'

function formatCLP(n: number) {
  return '$' + n.toLocaleString('es-CL')
}

function whatsappLink(tel: string, msg: string) {
  const num = tel.replace(/\D/g, '')
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
}

function mesLabel(mes: string) {
  const [y, m] = mes.split('-')
  return format(new Date(parseInt(y), parseInt(m) - 1, 1), 'MMMM yyyy', { locale: es })
}

export default function DashboardPage() {
  const supabase = createClient()
  const [pagos, setPagos] = useState<(Payment & { students: Student })[]>([])
  const [rutas, setRutas] = useState<Route[]>([])
  const [choferes, setChoferes] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)

  const mesActual = format(new Date(), 'yyyy-MM')
  const hoy = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    async function load() {
      const [{ data: p }, { data: r }, { data: d }] = await Promise.all([
        supabase.from('payments').select('*, students(*)').eq('mes', mesActual),
        supabase.from('routes').select('*, drivers(*)').eq('fecha', hoy),
        supabase.from('drivers').select('*').eq('activo', true),
      ])
      setPagos((p as any) || [])
      setRutas(r || [])
      setChoferes(d || [])
      setLoading(false)
    }
    load()
  }, [])

  const pagados = pagos.filter(p => p.estado === 'pagado')
  const atrasados = pagos.filter(p => p.estado === 'atrasado')
  const totalEsperado = pagos.reduce((s, p) => s + p.monto, 0)
  const totalRecaudado = pagados.reduce((s, p) => s + p.monto, 0)
  const pct = pagos.length ? Math.round((pagados.length / pagos.length) * 100) : 0

  const vanes = [1, 2, 3, 4, 5]

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Panel Principal</h1>
          <p className="text-lg text-slate-500 mt-1">
            {format(new Date(), "EEEE d 'de' MMMM 'de' yyyy", { locale: es })}
          </p>
        </div>

        {loading ? (
          <div className="text-xl text-slate-500">Cargando...</div>
        ) : (
          <>
            {/* Tarjeta pagos del mes */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-green-100 p-3 rounded-xl">
                  <CreditCard size={28} className="text-green-700" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Pagos de {mesLabel(mesActual)}
                  </h2>
                  <p className="text-lg text-slate-500">
                    {pagados.length} pagados de {pagos.length} alumnos
                  </p>
                </div>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-5 mb-4">
                <div
                  className="bg-green-500 h-5 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex justify-between text-lg">
                <span className="text-green-700 font-bold">
                  Recaudado: {formatCLP(totalRecaudado)}
                </span>
                <span className="text-slate-600">
                  Esperado: {formatCLP(totalEsperado)}
                </span>
              </div>
            </div>

            {/* Alumnos atrasados */}
            {atrasados.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-red-200 p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="bg-red-100 p-3 rounded-xl">
                    <Users size={28} className="text-red-700" />
                  </div>
                  <h2 className="text-2xl font-bold text-red-700">
                    Pagos Atrasados ({atrasados.length})
                  </h2>
                </div>
                <div className="space-y-3">
                  {atrasados.map(p => (
                    <div key={p.id} className="flex items-center justify-between bg-red-50 rounded-xl px-5 py-4">
                      <div>
                        <p className="text-lg font-bold text-slate-900">
                          {p.students?.nombre_alumno} {p.students?.apellido_alumno}
                        </p>
                        <p className="text-base text-slate-600">
                          Apoderado: {p.students?.nombre_apoderado} — {formatCLP(p.monto)}
                        </p>
                      </div>
                      <a
                        href={whatsappLink(
                          p.students?.telefono_apoderado || '',
                          `Hola ${p.students?.nombre_apoderado}, le recordamos que el pago de ${mesLabel(p.mes)} de ${p.students?.nombre_alumno} ${p.students?.apellido_alumno} por ${formatCLP(p.monto)} está pendiente. Muchas gracias.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-xl text-base font-semibold hover:bg-green-700 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle size={20} />
                        WhatsApp
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rutas de hoy */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-blue-100 p-3 rounded-xl">
                  <MapPin size={28} className="text-blue-700" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Rutas de Hoy</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {vanes.map(v => {
                  const ruta = rutas.find(r => r.van_numero === v)
                  const chofer = ruta?.drivers || choferes.find(c => c.van_principal === v)
                  const alumnos = ruta?.paradas?.filter(p => !p.ausente).length ?? 0
                  return (
                    <Link
                      key={v}
                      href={`/rutas?van=${v}&fecha=${hoy}`}
                      className="bg-slate-50 border-2 border-slate-200 rounded-xl p-5 text-center hover:border-blue-400 hover:bg-blue-50 transition-colors"
                    >
                      <div className="text-3xl font-bold text-blue-700 mb-1">Van {v}</div>
                      {ruta ? (
                        <>
                          <p className="text-base font-semibold text-slate-700">
                            {chofer ? `${chofer.nombre} ${chofer.apellido}` : 'Sin chofer'}
                          </p>
                          <p className="text-base text-slate-500">{alumnos} alumnos</p>
                        </>
                      ) : (
                        <p className="text-base text-slate-400">Sin ruta</p>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* Accesos rápidos */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { href: '/alumnos', label: 'Alumnos', icon: Users, color: 'bg-purple-600' },
                { href: '/pagos', label: 'Pagos', icon: CreditCard, color: 'bg-green-600' },
                { href: '/rutas', label: 'Rutas', icon: MapPin, color: 'bg-blue-600' },
                { href: '/choferes', label: 'Choferes', icon: Truck, color: 'bg-orange-600' },
              ].map(({ href, label, icon: Icon, color }) => (
                <Link
                  key={href}
                  href={href}
                  className={`${color} text-white rounded-2xl p-6 flex flex-col items-center gap-3 hover:opacity-90 transition-opacity shadow-sm`}
                >
                  <Icon size={36} />
                  <span className="text-xl font-bold">{label}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}
