export type UserRole = "admin" | "mensajero";

export interface UserAccount {
  hash: string;
  rol: UserRole;
}

export interface UserProfile {
  nombres?: string;
  apellidos?: string;
  cedula?: string;
  telefono?: string;
}

export interface Cliente {
  tarifaHora: number;
}

export interface TurnoRegistro {
  cliente: string;
  inicio: number;
  fin: number;
  duracionMin: number;
}

export interface EntregaRegistro {
  destino: string;
  cliente: string;
  metodoPago: string;
  duracionMin: number;
  fecha: string;
}

export interface UbicacionCoords {
  lat: number;
  lng: number;
  ts?: number;
}

export interface Pedido {
  id: number;
  destino: string;
  nota: string;
  cliente: string;
  metodoPago: string;
  foto: string | null;
  observacion: string | null;
  observacionTs: number | null;
  estado: "saliendo" | "entregado";
  salidaTs: number;
  entregaTs: number | null;
}

export interface MetodoPagoItem {
  id: string;
  label: string;
}

export interface RendimientoData {
  nombre?: string;
  usuario?: string;
  horas: number;
  cantEntregas: number;
  promedioMin: number;
}

export interface PagoUsuarioClienteDetalle {
  cliente: string;
  tarifa: number;
  horas: number;
  monto: number;
  turnosCount: number;
  turnos: TurnoRegistro[];
}

export interface PagoUsuarioData {
  usuario: string;
  nombres?: string;
  apellidos?: string;
  cedula?: string;
  telefono?: string;
  totalHoras: number;
  totalMonto: number;
  clientes: PagoUsuarioClienteDetalle[];
}

export interface EntregaDiaChartData {
  fecha: string;
  label: string;
  diaSemana: string;
  entregas: number;
  duracionPromedio: number;
}

export interface HorasMensajeroChartData {
  usuario: string;
  nombre: string;
  horas: number;
  entregas: number;
  monto: number;
}

export interface HorasClienteChartData {
  cliente: string;
  horas: number;
  tarifa: number;
  monto: number;
}

export interface RawTurnoItem {
  usuario: string;
  cliente: string;
  inicio: number;
  fin: number;
  duracionMin: number;
  tarifa: number;
  monto: number;
  fechaIso: string;
}

export interface RawEntregaItem {
  id?: string;
  usuario: string;
  nombreMensajero?: string;
  cliente: string;
  destino: string;
  metodoPago: string;
  duracionMin: number;
  fechaIso: string;
}

export interface MensajeroInfo {
  usuario: string;
  nombre: string;
}

export interface ClienteInfo {
  nombre: string;
  tarifa: number;
}

export interface DashboardMetricsData {
  totalEntregas: number;
  totalHoras: number;
  totalMonto: number;
  totalMensajeros: number;
  totalClientes: number;
  promedioMinPorEntrega: number;
  entregasPorDia: EntregaDiaChartData[];
  horasPorMensajero: HorasMensajeroChartData[];
  horasPorCliente: HorasClienteChartData[];
  todosTurnos: RawTurnoItem[];
  todasEntregas: RawEntregaItem[];
  listaMensajeros: MensajeroInfo[];
  listaClientes: ClienteInfo[];
}

export type TipoNotificacion = "entrega_completada" | "limite_horas";
export type PrioridadNotificacion = "info" | "alerta" | "urgente";

export interface NotificacionItem {
  id: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  usuario: string;
  nombreMensajero?: string;
  cliente?: string;
  destino?: string;
  metodoPago?: string;
  duracionMin?: number;
  horasTrabajadas?: number;
  limiteHoras?: number;
  fechaIso: string;
  leida: boolean;
  prioridad: PrioridadNotificacion;
}

export interface ConfiguracionNotificaciones {
  limiteHorasDiario: number;
  alertaSonora: boolean;
  notificarEntregas: boolean;
  notificarLimitesHoras: boolean;
}

