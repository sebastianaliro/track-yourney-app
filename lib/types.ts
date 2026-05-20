export interface Driver {
  id: string
  nombre: string
  apellido: string
  telefono: string
  van_principal: number
  activo: boolean
  created_at: string
}

export interface Student {
  id: string
  nombre_alumno: string
  apellido_alumno: string
  nombre_apoderado: string
  telefono_apoderado: string
  direccion_recogida: string
  direccion_destino: string
  van_asignada: number
  tarifa_mensual: number
  activo: boolean
  created_at: string
}

export interface Payment {
  id: string
  student_id: string
  mes: string
  monto: number
  fecha_pago: string | null
  estado: 'pendiente' | 'pagado' | 'atrasado'
  created_at: string
  students?: Student
}

export interface Parada {
  student_id: string
  orden: number
  tipo: 'recogida' | 'bajada'
  observacion?: string
  ausente?: boolean
}

export interface Route {
  id: string
  fecha: string
  van_numero: number
  driver_id: string | null
  paradas: Parada[]
  created_at: string
  drivers?: Driver
}
