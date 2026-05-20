'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard, Users, CreditCard, MapPin, Truck, LogOut
} from 'lucide-react'

const links = [
  { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { href: '/alumnos', label: 'Alumnos', icon: Users },
  { href: '/pagos', label: 'Pagos', icon: CreditCard },
  { href: '/rutas', label: 'Rutas', icon: MapPin },
  { href: '/choferes', label: 'Choferes', icon: Truck },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside className="w-64 min-h-screen bg-blue-900 text-white flex flex-col flex-shrink-0">
      <div className="p-6 border-b border-blue-700">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🚐</span>
          <div>
            <p className="text-xl font-bold leading-tight">Gonele</p>
            <p className="text-sm text-blue-300">Transporte Escolar</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-lg font-medium transition-colors ${
                active
                  ? 'bg-blue-700 text-white'
                  : 'text-blue-200 hover:bg-blue-800 hover:text-white'
              }`}
            >
              <Icon size={22} />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-blue-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-lg font-medium text-blue-200 hover:bg-blue-800 hover:text-white transition-colors"
        >
          <LogOut size={22} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
