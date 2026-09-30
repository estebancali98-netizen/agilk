export type UserRole = "admin" | "mensajero" | "cliente";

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
  direccion?: string;
  usuarioPortal?: string;
  clavePortal?: string;
}

export interface TurnoRegistro {
  cliente: string;
  inicio: number;
  fin: number;
  duracionMin: number;
  fotoPunto?: string | null;
  fecha?: string;
}

export interface TurnoActivoState {
  usuario: string;
  cliente: string;
  inicio: number;
  fotoPunto?: string | null;
  coords?: UbicacionCoords | null;
  activo: boolean;
  actualizadoTs: number;
}

export interface EntregaRegistro {
  destino: string;
  cliente: string;
  metodoPago: string;
  duracionMin: number;
  fecha: string;
  distanciaKm?: number;
  tiempoEstimadoMin?: number;
  foto?: string | null;
  fotoDatafono?: string | null;
  nota?: string;
  novedades?: NovedadItem[];
}

export type TipoNovedad =
  | "varado"
  | "esperando_cliente"
  | "cliente_no_responde"
  | "dejado_en_porteria"
  | "direccion_incorrecta"
  | "lluvia_fuerte"
  | "otro";

export interface NovedadItem {
  id: string;
  tipo: TipoNovedad;
  label: string;
  nota?: string;
  timestamp: number;
  fechaLegible: string;
  usuario: string;
  cliente?: string;
  destino?: string;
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
  fotoDatafono?: string | null;
  observacion: string | null;
  observacionTs: number | null;
  novedades?: NovedadItem[];
  distanciaKm?: number;
  tiempoEstimadoMin?: number;
  estado: "saliendo" | "entregado";
  salidaTs: number;
  entregaTs: number | null;
  idPedidoCliente?: string;
}

export interface PedidoCliente {
  id: string;
  cliente: string;
  destino: string;
  destinatarioNombre?: string;
  destinatarioTelefono?: string;
  numeroFactura?: string;
  metodoPago: string;
  valorCobrar?: number | string;
  vueltasDe?: string;
  tipoPaquete?: string;
  prioridad?: "normal" | "urgente";
  nota?: string;
  estado: "pendiente" | "solicitado" | "en_ruta" | "entregado" | "cancelado" | "rechazado";
  mensajeroAsignado?: string;
  rechazadoPor?: string[];
  creadoTs: number;
  salidaTs?: number;
  entregaTs?: number | null;
  duracionMin?: number;
  foto?: string | null;
  fotoDatafono?: string | null;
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
  entregas?: EntregaRegistro[];
}

export interface PagoUsuarioData {
  usuario: string;
  nombres?: string;
  apellidos?: string;
  cedula?: string;
  telefono?: string;
  totalHoras: number;
  totalMonto: number;
  totalEntregas?: number;
  clientes: PagoUsuarioClienteDetalle[];
}

export interface EntregaDiaChartData {
  fecha: string;
  label: string;
  diaSemana: string;
  entregas: number;
  duracionPromedio: number;
  pedidosTotales?: number;
  efectivoCount?: number;
  datafonoCount?: number;
  transferenciaCount?: number;
}

export interface HorasMensajeroChartData {
  usuario: string;
  nombre: string;
  horas: number;
  entregas: number;
  monto: number;
  promedioMinPorEntrega?: number;
  entregasPorHora?: number;
  rendimientoScore?: number;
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
  promedioEntregasPorMensajero?: number;
  promedioHorasPorMensajero?: number;
  promedioEntregasPorHoraGeneral?: number;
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

export interface ConfiguracionFotos {
  autoLimpiezaSemanal: boolean;
  diasRetencion: number;
  exigirFotoTurno: boolean;
  ultimaLimpiezaTs?: number;
}

export const CONFIG_FOTOS_DEFAULT: ConfiguracionFotos = {
  autoLimpiezaSemanal: true,
  diasRetencion: 7,
  exigirFotoTurno: false,
};


