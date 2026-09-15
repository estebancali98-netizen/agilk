import React, { useState, useEffect } from "react";
import {
  Users,
  Building2,
  Wallet,
  MapPin,
  BarChart3,
  LogOut,
  UserPlus,
  Shield,
  RefreshCw,
  X,
  Phone,
  CreditCard,
  CheckCircle2,
  Trash2,
  Folder,
  FolderOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  AlertTriangle,
  Bike,
  Clock,
  Calendar,
  CalendarDays,
  Layers,
  Monitor,
  Smartphone,
  Pencil,
  FileText,
  Download,
  Activity,
  Bell,
  BellRing,
  PackageCheck,
  ChevronRight,
  HardDrive,
} from "lucide-react";
import {
  UserProfile,
  Cliente,
  PagoUsuarioData,
  PagoUsuarioClienteDetalle,
  RendimientoData,
  UbicacionCoords,
  TurnoRegistro,
  DashboardMetricsData,
  NotificacionItem,
  ConfiguracionNotificaciones,
  TurnoActivoState,
} from "../types";
import { AdminDashboardCharts } from "./AdminDashboardCharts";
import { ModalReportePDF } from "./ModalReportePDF";
import { AdminEntregasCalendario } from "./AdminEntregasCalendario";
import {
  AdminNotificacionesModal,
  NotificacionToastBanner,
} from "./AdminNotificacionesModal";
import { AdminFotosModal } from "./AdminFotosModal";
import {
  Logo,
  Metric,
  TOKENS,
  moneda,
  tiempoDesde,
  shellStyle,
  phoneStyle,
  inputStyle,
  primaryBtn,
  primaryBtnSm,
  iconBtn,
  dashedBtn,
  cardStyle,
  cardTitle,
  metaRow,
  emptyStyle,
  successBanner,
  tabsRow,
  tabBtn,
} from "./Common";
import {
  leerLista,
  leerPerfil,
  guardarPerfil,
  registrarMensajero,
  leerClientes,
  guardarClientes,
  leerUbicacion,
  leerObjeto,
  guardarObjeto,
  hashSimple,
  eliminarMensajero,
  eliminarCliente,
  crearCuentaAdmin,
  leerAdministradores,
  eliminarCuentaAdmin,
  obtenerDatosDashboard,
  modificarCliente,
  modificarMensajero,
  modificarAdmin,
  leerNotificaciones,
  guardarNotificaciones,
  marcarNotificacionLeida,
  marcarTodasNotificacionesLeidas,
  eliminarNotificacion,
  limpiarNotificaciones,
  leerConfiguracionNotificaciones,
  guardarConfiguracionNotificaciones,
  verificarYNotificarLimitesHoras,
  crearNotificacionPrueba,
  CONFIG_NOTIFICACIONES_DEFAULT,
  suscribirTurnosActivosTodos,
} from "../services/storage";

interface AdminPanelProps {
  onLogout: () => void;
}

interface MensajeroItem extends UserProfile {
  usuario: string;
}

export function AdminPanel({ onLogout }: AdminPanelProps) {
  const [tab, setTab] = useState<"dashboard" | "calendario" | "usuarios" | "clientes" | "pagos" | "ubicaciones" | "rendimiento">("dashboard");
  const [modoAncho, setModoAncho] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardMetricsData | null>(null);
  const [cargandoDashboard, setCargandoDashboard] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [tick, setTick] = useState(0);
  const [totalMensajeros, setTotalMensajeros] = useState(0);
  const [mensajeExito, setMensajeExito] = useState("");

  // Estado del Modal de Reporte PDF y sub-vista de Dashboard unificado
  const [modalReporteAbierto, setModalReporteAbierto] = useState<boolean>(false);
  const [mensajeroReporteSeleccionado, setMensajeroReporteSeleccionado] = useState<string>("");
  const [subVistaDashboard, setSubVistaDashboard] = useState<"todo" | "graficas" | "operativo">("todo");

  // Sistema de Notificaciones y Alertas de Horas Límites
  const [notificaciones, setNotificaciones] = useState<NotificacionItem[]>([]);
  const [configuracionNotif, setConfiguracionNotif] = useState<ConfiguracionNotificaciones>(CONFIG_NOTIFICACIONES_DEFAULT);
  const [modalNotificacionesAbierto, setModalNotificacionesAbierto] = useState<boolean>(false);
  const [modalFotosAbierto, setModalFotosAbierto] = useState<boolean>(false);
  const [toastNotificacion, setToastNotificacion] = useState<NotificacionItem | null>(null);
  const [ultimoIdNotificacion, setUltimoIdNotificacion] = useState<string | null>(null);

  const notificacionesNoLeidasCount = notificaciones.filter((n) => !n.leida).length;

  // Usuarios (Mensajeros + Administradores)
  const [mensajeros, setMensajeros] = useState<MensajeroItem[]>([]);
  const [admins, setAdmins] = useState<string[]>([]);
  const [filtroRol, setFiltroRol] = useState<"todos" | "mensajeros" | "admins">("todos");
  const [formUsuario, setFormUsuario] = useState(false);
  const [tipoUsuarioNuevo, setTipoUsuarioNuevo] = useState<"mensajero" | "admin">("mensajero");
  const [errorUsuario, setErrorUsuario] = useState("");
  const [guardandoUsuario, setGuardandoUsuario] = useState(false);
  const [campoU, setCampoU] = useState({
    usuario: "",
    password: "",
    nombres: "",
    apellidos: "",
    cedula: "",
    telefono: "",
  });

  // Modal de confirmación para eliminar usuario
  const [usuarioAEliminar, setUsuarioAEliminar] = useState<{
    usuario: string;
    tipo: "mensajero" | "admin";
    nombre?: string;
  } | null>(null);

  // Estados para modificar usuario (mensajero o admin)
  const [usuarioAEditar, setUsuarioAEditar] = useState<{
    usuario: string;
    tipo: "mensajero" | "admin";
    nombres: string;
    apellidos: string;
    cedula: string;
    telefono: string;
    nuevoPassword: string;
  } | null>(null);
  const [guardandoUsuarioEdit, setGuardandoUsuarioEdit] = useState(false);
  const [errorUsuarioEdit, setErrorUsuarioEdit] = useState<string | null>(null);

  // Clientes
  const [clientes, setClientes] = useState<Record<string, Cliente>>({});
  const [formCliente, setFormCliente] = useState(false);
  const [errorCliente, setErrorCliente] = useState("");
  const [campoC, setCampoC] = useState({ nombre: "", tarifa: "" });
  const [clienteAEliminar, setClienteAEliminar] = useState<string | null>(null);

  // Estados para modificar cliente
  const [clienteAEditar, setClienteAEditar] = useState<{
    nombreOriginal: string;
    nombre: string;
    tarifa: string;
  } | null>(null);
  const [guardandoClienteEdit, setGuardandoClienteEdit] = useState(false);
  const [errorClienteEdit, setErrorClienteEdit] = useState<string | null>(null);

  // Pagos agrupados por Usuario y filtro de fechas para liquidar
  const [pagosPorUsuario, setPagosPorUsuario] = useState<PagoUsuarioData[]>([]);
  const [carpetasAbiertas, setCarpetasAbiertas] = useState<Record<string, boolean>>({});
  const [copiadoUsuario, setCopiadoUsuario] = useState<string | null>(null);
  const [pagoFechaInicio, setPagoFechaInicio] = useState<string>("");
  const [pagoFechaFin, setPagoFechaFin] = useState<string>("");

  // Ubicaciones y Turnos Activos en Tiempo Real
  const [ubicaciones, setUbicaciones] = useState<{ usuario: string; loc: UbicacionCoords | null }[]>([]);
  const [turnosActivos, setTurnosActivos] = useState<{ usuario: string; turno: TurnoActivoState }[]>([]);
  const [fotoPuntoModal, setFotoPuntoModal] = useState<{ usuario: string; cliente: string; foto: string } | null>(null);

  // Rendimiento
  const [rendimiento, setRendimiento] = useState<RendimientoData[]>([]);
  const [rendimientoVista, setRendimientoVista] = useState<"mensajeros" | "clientes" | "total">("mensajeros");

  // Cargas de datos
  async function cargarUsuarios() {
    setCargando(true);
    const [usuariosMensajeros, administradores] = await Promise.all([
      leerLista<string>("agilk-mensajeros"),
      leerAdministradores(),
    ]);

    const datos: MensajeroItem[] = [];
    for (const u of usuariosMensajeros) {
      const perfil = await leerPerfil(u);
      datos.push({ usuario: u, ...perfil });
    }

    setMensajeros(datos);
    setAdmins(administradores);
    setTotalMensajeros(usuariosMensajeros.length);
    setCargando(false);
  }

  async function cargarClientes() {
    setCargando(true);
    const obj = await leerClientes();
    setClientes(obj || {});
    setCargando(false);
  }

  async function cargarPagos(fechaDesde?: string, fechaHasta?: string) {
    setCargando(true);
    const [clientesObj, usuarios] = await Promise.all([
      leerClientes(),
      leerLista<string>("agilk-mensajeros"),
    ]);

    const fInicio = fechaDesde !== undefined ? fechaDesde : pagoFechaInicio;
    const fFin = fechaHasta !== undefined ? fechaHasta : pagoFechaFin;

    const inicioMs = fInicio ? new Date(`${fInicio}T00:00:00`).getTime() : 0;
    const finMs = fFin ? new Date(`${fFin}T23:59:59.999`).getTime() : Infinity;

    const lista: PagoUsuarioData[] = [];

    for (const u of usuarios) {
      const perfil = await leerPerfil(u);
      const todosTurnos = await leerLista<TurnoRegistro>(`agilk-turnos:${u}`);

      // Filtrar turnos según rango de fechas en calendario si están configuradas
      const turnos = todosTurnos.filter((t) => {
        if (!fInicio && !fFin) return true;
        const ts = t.inicio || t.fin || 0;
        return ts >= inicioMs && ts <= finMs;
      });

      // Agrupar turnos por cliente
      const turnosPorCliente: Record<string, TurnoRegistro[]> = {};
      for (const t of turnos) {
        const clienteNom = (t.cliente || "Sin cliente").trim();
        if (!turnosPorCliente[clienteNom]) {
          turnosPorCliente[clienteNom] = [];
        }
        turnosPorCliente[clienteNom].push(t);
      }

      const clientesDetalle: PagoUsuarioClienteDetalle[] = [];
      let totalHoras = 0;
      let totalMonto = 0;

      for (const [nomCliente, turnosDelCliente] of Object.entries(turnosPorCliente)) {
        const minutosTotales = turnosDelCliente.reduce((acc, t) => acc + (t.duracionMin || 0), 0);
        const horas = minutosTotales / 60;
        const tarifa = clientesObj[nomCliente]?.tarifaHora || 0;
        const monto = horas * tarifa;

        totalHoras += horas;
        totalMonto += monto;

        clientesDetalle.push({
          cliente: nomCliente,
          tarifa,
          horas,
          monto,
          turnosCount: turnosDelCliente.length,
          turnos: turnosDelCliente,
        });
      }

      // Ordenar clientes por mayor monto generado
      clientesDetalle.sort((a, b) => b.monto - a.monto);

      lista.push({
        usuario: u,
        nombres: perfil?.nombres,
        apellidos: perfil?.apellidos,
        cedula: perfil?.cedula,
        telefono: perfil?.telefono,
        totalHoras,
        totalMonto,
        clientes: clientesDetalle,
      });
    }

    // Ordenar mensajeros por mayor monto
    lista.sort((a, b) => b.totalMonto - a.totalMonto);

    setPagosPorUsuario(lista);
    setCargando(false);
  }

  async function cargarUbicaciones() {
    setCargando(true);
    const usuarios = await leerLista<string>("agilk-mensajeros");
    const datos: { usuario: string; loc: UbicacionCoords | null }[] = [];
    for (const u of usuarios) {
      const loc = await leerUbicacion(u);
      datos.push({ usuario: u, loc });
    }
    setUbicaciones(datos);
    setCargando(false);
  }

  async function cargarRendimiento() {
    setCargando(true);
    const usuarios = await leerLista<string>("agilk-mensajeros");
    const datos: RendimientoData[] = [];
    for (const u of usuarios) {
      const turnos = await leerLista<TurnoRegistro>(`agilk-turnos:${u}`);
      const entregas = await leerLista<{ duracionMin: number }>(`agilk-entregas:${u}`);
      const horas = turnos.reduce((s, t) => s + (t.duracionMin || 0), 0) / 60;
      const promedioMin = entregas.length
        ? entregas.reduce((s, e) => s + (e.duracionMin || 0), 0) / entregas.length
        : 0;
      datos.push({
        usuario: u,
        horas,
        cantEntregas: entregas.length,
        promedioMin,
      });
    }
    setRendimiento(datos);
    setCargando(false);
  }

  async function cargarDashboard() {
    setCargandoDashboard(true);
    try {
      const data = await obtenerDatosDashboard();
      setDashboardData(data);
    } catch (err) {
      console.error("Error al cargar dashboard de métricas:", err);
    } finally {
      setCargandoDashboard(false);
    }
  }

  useEffect(() => {
    if (tab === "dashboard") cargarDashboard();
    if (tab === "usuarios") cargarUsuarios();
    if (tab === "clientes") cargarClientes();
    if (tab === "pagos") cargarPagos(pagoFechaInicio, pagoFechaFin);
    if (tab === "ubicaciones") cargarUbicaciones();
    if (tab === "rendimiento") {
      cargarRendimiento();
      cargarDashboard();
    }
  }, [tab, tick, pagoFechaInicio, pagoFechaFin]);

  useEffect(() => {
    // Sincronización en tiempo real con Firebase Firestore para turnos activos
    const unsubTurnos = suscribirTurnosActivosTodos((lista) => {
      setTurnosActivos(lista);
    });
    return () => unsubTurnos();
  }, []);

  useEffect(() => {
    if (tab !== "ubicaciones") return;
    const interval = setInterval(cargarUbicaciones, 20000);
    return () => clearInterval(interval);
  }, [tab]);

  // Cargar notificaciones y configuración inicial
  async function cargarNotificacionesYConfig() {
    try {
      const [cfg, lista] = await Promise.all([
        leerConfiguracionNotificaciones(),
        leerNotificaciones(),
      ]);
      setConfiguracionNotif(cfg);
      setNotificaciones(lista);
      if (lista.length > 0 && !ultimoIdNotificacion) {
        setUltimoIdNotificacion(lista[0].id);
      }
    } catch (err) {
      console.error("Error al cargar notificaciones:", err);
    }
  }

  // Comprobar notificaciones y límites periódicamente
  async function revisarNotificacionesPeriodicas() {
    try {
      // 1. Auditar límites de horas predefinidos
      await verificarYNotificarLimitesHoras();

      // 2. Obtener lista actualizada
      const lista = await leerNotificaciones();
      setNotificaciones(lista);

      // 3. Notificar en vivo si hay nuevo aviso no leído
      if (lista.length > 0) {
        const masReciente = lista[0];
        if (ultimoIdNotificacion && masReciente.id !== ultimoIdNotificacion && !masReciente.leida) {
          setToastNotificacion(masReciente);
          setTimeout(() => {
            setToastNotificacion((actual) => (actual?.id === masReciente.id ? null : actual));
          }, 6500);
        }
        setUltimoIdNotificacion(masReciente.id);
      }
    } catch (err) {
      console.error("Error en sondeo de notificaciones:", err);
    }
  }

  useEffect(() => {
    cargarNotificacionesYConfig();
    const interval = setInterval(revisarNotificacionesPeriodicas, 4500);
    return () => clearInterval(interval);
  }, [ultimoIdNotificacion]);

  // Manejo de creación de usuarios (Mensajero o Administrador)
  async function crearUsuario() {
    const { usuario, password, nombres, apellidos, cedula, telefono } = campoU;
    const u = usuario.trim().toLowerCase();

    if (!u || !password) {
      setErrorUsuario("El nombre de usuario y contraseña son obligatorios");
      return;
    }

    if (tipoUsuarioNuevo === "mensajero" && (!nombres.trim() || !apellidos.trim() || !cedula.trim())) {
      setErrorUsuario("Para mensajeros, completa nombres, apellidos y cédula");
      return;
    }

    setGuardandoUsuario(true);
    setErrorUsuario("");

    try {
      if (tipoUsuarioNuevo === "admin") {
        const res = await crearCuentaAdmin(u, password);
        if (!res.success) {
          setErrorUsuario(res.error || "No se pudo crear el administrador");
          setGuardandoUsuario(false);
          return;
        }
        if (nombres.trim() || telefono.trim()) {
          await guardarPerfil(u, {
            nombres: nombres.trim(),
            apellidos: apellidos.trim(),
            cedula: cedula.trim(),
            telefono: telefono.trim(),
          });
        }
        setMensajeExito(`Administrador "@${u}" creado con éxito`);
      } else {
        const cuentas = await leerObjeto<Record<string, { hash: string; rol: string }>>("agilk-cuentas");
        if (cuentas[u]) {
          setErrorUsuario("Ese nombre de usuario ya existe en el sistema");
          setGuardandoUsuario(false);
          return;
        }
        cuentas[u] = { hash: hashSimple(password), rol: "mensajero" };
        await guardarObjeto("agilk-cuentas", cuentas);
        await guardarPerfil(u, {
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          cedula: cedula.trim(),
          telefono: telefono.trim(),
        });
        await registrarMensajero(u);
        setMensajeExito(`Mensajero "@${u}" registrado con éxito`);
      }

      setCampoU({
        usuario: "",
        password: "",
        nombres: "",
        apellidos: "",
        cedula: "",
        telefono: "",
      });
      setFormUsuario(false);
      setGuardandoUsuario(false);
      setTick((t) => t + 1);
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      console.error(err);
      setErrorUsuario("Error al guardar usuario");
      setGuardandoUsuario(false);
    }
  }

  // Confirmar y ejecutar eliminación de usuario
  async function confirmarEliminarUsuario() {
    if (!usuarioAEliminar) return;
    const { usuario, tipo } = usuarioAEliminar;

    try {
      if (tipo === "admin") {
        await eliminarCuentaAdmin(usuario);
        setMensajeExito(`Administrador "@${usuario}" eliminado`);
      } else {
        await eliminarMensajero(usuario);
        setMensajeExito(`Mensajero "@${usuario}" eliminado y datos purgados`);
      }
      setUsuarioAEliminar(null);
      setTick((t) => t + 1);
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      console.error("Error al eliminar usuario:", err);
    }
  }

  // Clientes
  async function crearCliente() {
    const { nombre, tarifa } = campoC;
    const tarifaNum = Number(tarifa);
    if (!nombre.trim() || !tarifa || isNaN(tarifaNum) || tarifaNum <= 0) {
      setErrorCliente("Completa el nombre y una tarifa por hora válida");
      return;
    }
    const nombreTrim = nombre.trim();
    const obj = await leerClientes();
    if (obj[nombreTrim]) {
      setErrorCliente("Ese cliente ya existe");
      return;
    }
    obj[nombreTrim] = { tarifaHora: tarifaNum };
    const ok = await guardarClientes(obj);
    if (!ok) {
      setErrorCliente("No se pudo guardar el cliente. Intenta de nuevo.");
      return;
    }
    setCampoC({ nombre: "", tarifa: "" });
    setErrorCliente("");
    setFormCliente(false);
    setTick((t) => t + 1);
    setMensajeExito(`Cliente "${nombreTrim}" creado exitosamente`);
    setTimeout(() => setMensajeExito(""), 4000);
  }

  async function confirmarEliminarCliente() {
    if (!clienteAEliminar) return;
    try {
      await eliminarCliente(clienteAEliminar);
      setMensajeExito(`Cliente "${clienteAEliminar}" eliminado con éxito`);
      setClienteAEliminar(null);
      setTick((t) => t + 1);
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      console.error("Error al eliminar cliente:", err);
    }
  }

  // Guardar modificaciones de usuario (mensajero o administrador)
  async function guardarModificacionUsuario() {
    if (!usuarioAEditar) return;
    setErrorUsuarioEdit(null);
    setGuardandoUsuarioEdit(true);

    try {
      if (usuarioAEditar.tipo === "mensajero") {
        if (!usuarioAEditar.nombres.trim()) {
          setErrorUsuarioEdit("El nombre es obligatorio");
          setGuardandoUsuarioEdit(false);
          return;
        }
        const res = await modificarMensajero(usuarioAEditar.usuario, {
          nombres: usuarioAEditar.nombres,
          apellidos: usuarioAEditar.apellidos,
          cedula: usuarioAEditar.cedula,
          telefono: usuarioAEditar.telefono,
          nuevoPassword: usuarioAEditar.nuevoPassword ? usuarioAEditar.nuevoPassword.trim() : undefined,
        });
        if (!res.success) {
          setErrorUsuarioEdit(res.error || "Error al actualizar datos del mensajero");
          setGuardandoUsuarioEdit(false);
          return;
        }
      } else {
        // Administrador
        if (!usuarioAEditar.nuevoPassword || usuarioAEditar.nuevoPassword.trim().length < 4) {
          setErrorUsuarioEdit("La nueva contraseña debe tener al menos 4 caracteres");
          setGuardandoUsuarioEdit(false);
          return;
        }
        const res = await modificarAdmin(usuarioAEditar.usuario, usuarioAEditar.nuevoPassword.trim());
        if (!res.success) {
          setErrorUsuarioEdit(res.error || "Error al actualizar contraseña del administrador");
          setGuardandoUsuarioEdit(false);
          return;
        }
      }

      setGuardandoUsuarioEdit(false);
      setUsuarioAEditar(null);
      setMensajeExito(`Usuario "@${usuarioAEditar.usuario}" modificado con éxito`);
      setTick((t) => t + 1);
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      console.error("Error al modificar usuario:", err);
      setErrorUsuarioEdit("Ocurrió un error inesperado al guardar los cambios");
      setGuardandoUsuarioEdit(false);
    }
  }

  // Guardar modificaciones de cliente
  async function guardarModificacionCliente() {
    if (!clienteAEditar) return;
    setErrorClienteEdit(null);

    const nombreNuevo = clienteAEditar.nombre.trim();
    const tarifaNum = Number(clienteAEditar.tarifa);

    if (!nombreNuevo) {
      setErrorClienteEdit("El nombre del cliente no puede estar vacío");
      return;
    }
    if (isNaN(tarifaNum) || tarifaNum <= 0) {
      setErrorClienteEdit("La tarifa debe ser un valor numérico mayor a 0");
      return;
    }

    setGuardandoClienteEdit(true);
    try {
      const res = await modificarCliente(
        clienteAEditar.nombreOriginal,
        nombreNuevo,
        tarifaNum
      );
      if (!res.success) {
        setErrorClienteEdit(res.error || "Error al actualizar el cliente");
        setGuardandoClienteEdit(false);
        return;
      }

      setGuardandoClienteEdit(false);
      setClienteAEditar(null);
      setMensajeExito(`Cliente "${nombreNuevo}" modificado exitosamente`);
      setTick((t) => t + 1);
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      console.error("Error al modificar cliente:", err);
      setErrorClienteEdit("Ocurrió un error inesperado al actualizar el cliente");
      setGuardandoClienteEdit(false);
    }
  }

  // Subcarpeta toggle
  function toggleCarpeta(usuario: string) {
    setCarpetasAbiertas((prev) => ({
      ...prev,
      [usuario]: !prev[usuario],
    }));
  }

  // Copiar resumen de liquidación de un usuario para WhatsApp
  function copiarLiquidacion(item: PagoUsuarioData) {
    const nombreCompleto = item.nombres
      ? `${item.nombres} ${item.apellidos || ""}`
      : `@${item.usuario}`;

    const periodoTexto =
      pagoFechaInicio && pagoFechaFin
        ? `${pagoFechaInicio} al ${pagoFechaFin}`
        : pagoFechaInicio
        ? `Desde ${pagoFechaInicio}`
        : pagoFechaFin
        ? `Hasta ${pagoFechaFin}`
        : "Histórico acumulado";

    let texto = `📋 *RESUMEN DE LIQUIDACIÓN AGILK*\n`;
    texto += `👤 *Mensajero:* ${nombreCompleto} (@${item.usuario})\n`;
    if (item.cedula) texto += `🆔 *Cédula:* ${item.cedula}\n`;
    texto += `📅 *Período:* ${periodoTexto}\n`;
    texto += `⏱️ *Total Horas Trabajadas:* ${item.totalHoras.toFixed(1)} h\n`;
    texto += `💰 *TOTAL A LIQUIDAR:* ${moneda(item.totalMonto)} COP\n`;
    texto += `----------------------------------------\n`;
    texto += `📁 *CLIENTES TRABAJADOS:*\n`;

    if (item.clientes.length === 0) {
      texto += `• Sin turnos registrados con clientes en este período\n`;
    } else {
      item.clientes.forEach((c, idx) => {
        texto += `${idx + 1}. *${c.cliente}*\n`;
        texto += `   • Tarifa: ${moneda(c.tarifa)}/h\n`;
        texto += `   • Horas: ${c.horas.toFixed(1)} h (${c.turnosCount} ${c.turnosCount === 1 ? "turno" : "turnos"})\n`;
        texto += `   • Subtotal: ${moneda(c.monto)} COP\n`;
      });
    }

    texto += `----------------------------------------\n`;
    texto += `Generado por AGILK Portal · Responsabilidad y confianza`;

    navigator.clipboard.writeText(texto).then(() => {
      setCopiadoUsuario(item.usuario);
      setTimeout(() => setCopiadoUsuario(null), 3000);
    });
  }

  // Totales globales para pestaña pagos
  const totalHorasGlobal = pagosPorUsuario.reduce((acc, p) => acc + p.totalHoras, 0);
  const totalMontoGlobal = pagosPorUsuario.reduce((acc, p) => acc + p.totalMonto, 0);

  return (
    <div
      style={shellStyle}
      id="admin-screen"
      className="w-full min-h-screen bg-[#F3F5F9] px-2.5 py-4 sm:px-6 sm:py-8 font-['Inter'] flex justify-center"
    >
      <div
        id="admin-card"
        style={{
          width: modoAncho ? "100%" : 460,
          maxWidth: modoAncho ? 1160 : "100%",
          background: "#fff",
          borderRadius: 22,
          padding: modoAncho ? "24px 28px" : 20,
          boxShadow: "0 1px 3px rgba(16,24,40,0.05), 0 10px 25px rgba(16,24,40,0.08)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          transition: "max-width 0.2s ease",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="flex items-center gap-3">
            <Logo size={24} />
            <div
              id="admin-badge"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#123E8F]/10 text-[#123E8F] text-xs font-semibold"
            >
              <Shield size={13} />
              Panel de Administrador
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Selector de modo de pantalla PC / Móvil */}
            <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0]">
              <button
                type="button"
                id="toggle-view-pc"
                onClick={() => setModoAncho(true)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                  modoAncho ? "bg-white text-[#123E8F] shadow-xs" : "text-[#64748B] hover:text-[#0F172A]"
                }`}
                title="Vista amplia optimizada para PC / Escritorio"
              >
                <Monitor size={13} />
                <span className="hidden sm:inline">PC / Escritorio</span>
              </button>
              <button
                type="button"
                id="toggle-view-mobile"
                onClick={() => setModoAncho(false)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                  !modoAncho ? "bg-white text-[#123E8F] shadow-xs" : "text-[#64748B] hover:text-[#0F172A]"
                }`}
                title="Vista compacta móvil"
              >
                <Smartphone size={13} />
                <span className="hidden sm:inline">Móvil</span>
              </button>
            </div>

            {/* Botón de Campana de Notificaciones y Alertas */}
            <button
              type="button"
              id="admin-notificaciones-bell-btn"
              onClick={() => setModalNotificacionesAbierto(true)}
              className="relative p-2 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-slate-700 transition-colors flex items-center justify-center cursor-pointer border border-[#E2E8F0]"
              title={`Centro de Notificaciones (${notificacionesNoLeidasCount} sin leer)`}
            >
              {notificacionesNoLeidasCount > 0 ? (
                <BellRing size={18} className="text-amber-600" />
              ) : (
                <Bell size={18} className="text-slate-600" />
              )}
              {notificacionesNoLeidasCount > 0 && (
                <span
                  id="badge-notificaciones-header"
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-xs"
                >
                  {notificacionesNoLeidasCount > 9 ? "9+" : notificacionesNoLeidasCount}
                </span>
              )}
            </button>

            {/* Botón de Almacenamiento y Limpieza de Fotos */}
            <button
              type="button"
              id="admin-fotos-btn"
              onClick={() => setModalFotosAbierto(true)}
              className="p-2 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-slate-700 transition-colors flex items-center justify-center cursor-pointer border border-[#E2E8F0]"
              title="Almacenamiento y Limpieza Semanal de Fotos"
            >
              <HardDrive size={18} className="text-blue-600" />
            </button>

            <button
              id="admin-logout-btn"
              onClick={onLogout}
              style={iconBtn}
              title="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Counter Card */}
        <div
          id="admin-total-counter-card"
          style={{
            borderRadius: 14,
            padding: "14px 18px",
            background: TOKENS.blueDeep,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="bg-white/10 p-2.5 rounded-lg flex items-center justify-center">
              <Users size={20} color="#fff" />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 700,
                  fontSize: 20,
                  color: "#fff",
                }}
              >
                {mensajeros.length} {mensajeros.length === 1 ? "mensajero" : "mensajeros"}
                <span style={{ fontSize: 13, fontWeight: 500, color: "#B7C7EA", marginLeft: 8 }}>
                  · {admins.length} {admins.length === 1 ? "admin" : "admins"}
                </span>
              </div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11.5, color: "#B7C7EA" }}>
                {Object.keys(clientes).length} {Object.keys(clientes).length === 1 ? "cliente registrado" : "clientes registrados"}
              </div>
            </div>
          </div>
          <button
            id="refresh-all-btn"
            onClick={() => setTick((t) => t + 1)}
            style={{ ...iconBtn, color: "#B7C7EA" }}
            title="Actualizar datos"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          id="admin-tabs"
          className="flex flex-wrap gap-1.5 p-1 bg-[#F8FAFC] border border-[#E1E6EF] rounded-xl overflow-x-auto"
        >
          {[
            ["dashboard", "Dashboard & Rendimiento", BarChart3],
            ["calendario", "Calendario de Entregas", CalendarDays],
            ["usuarios", "Usuarios", Users],
            ["clientes", "Clientes", Building2],
            ["pagos", "Pagos por Usuario", Wallet],
            ["ubicaciones", "Mapa GPS", MapPin],
          ].map(([key, label, IconComponent]: any) => {
            const isSelected = tab === key || (key === "dashboard" && tab === "rendimiento");
            return (
              <button
                key={key}
                id={`admin-tab-${key}`}
                onClick={() => setTab(key as any)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:bg-[#EDF2F7] hover:text-[#0F172A]"
                }`}
              >
                <IconComponent size={14} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* ======================================================== */}
        {/* PESTAÑA: DASHBOARD Y RENDIMIENTO OPERATIVO (UNIFICADO)   */}
        {/* ======================================================== */}
        {(tab === "dashboard" || tab === "rendimiento") && (
          <div id="tab-content-dashboard" className="w-full mt-2 flex flex-col gap-5">
            {/* Barra superior de control del Dashboard & Rendimiento */}
            <div
              id="dashboard-header-bar"
              className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#0A2861] via-[#123E8F] to-[#1E40AF] text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-xs text-amber-300">
                  <BarChart3 size={24} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white font-['Space_Grotesk'] m-0 flex items-center gap-2">
                    Dashboard & Rendimiento Operativo
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      En vivo
                    </span>
                  </h2>
                  <p className="text-xs text-blue-100 m-0 mt-0.5">
                    Métricas de productividad, analítica interactiva y generación de reportes oficiales en PDF
                  </p>
                </div>
              </div>

              {/* Botón de acción rápida: Generar Reporte PDF, Calendario y Notificaciones */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  id="btn-notificaciones-dashboard-top"
                  onClick={() => setModalNotificacionesAbierto(true)}
                  className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer relative"
                  title="Abrir centro de notificaciones y límites de horas"
                >
                  <Bell size={15} className="text-amber-300" />
                  <span>Notificaciones</span>
                  {notificacionesNoLeidasCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      {notificacionesNoLeidasCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  id="btn-fotos-almacenamiento-top"
                  onClick={() => setModalFotosAbierto(true)}
                  className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Gestión de almacenamiento y limpieza de fotos"
                >
                  <HardDrive size={15} className="text-amber-300" />
                  <span>Limpieza de Fotos</span>
                </button>

                <button
                  type="button"
                  id="btn-ir-a-calendario-top"
                  onClick={() => setTab("calendario")}
                  className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Abrir vista de calendario interactivo de entregas"
                >
                  <CalendarDays size={15} className="text-amber-300" />
                  <span>Ver Calendario</span>
                </button>

                <button
                  type="button"
                  id="btn-generar-reporte-pdf-top"
                  onClick={() => {
                    setMensajeroReporteSeleccionado(mensajeros[0]?.usuario || "");
                    setModalReporteAbierto(true);
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-bold rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 transition-all flex items-center gap-2 shadow-md hover:shadow-lg cursor-pointer"
                  title="Generar e imprimir reporte oficial de cualquier mensajero en PDF"
                >
                  <FileText size={16} />
                  <span>Generar Reporte PDF</span>
                </button>

                <button
                  type="button"
                  id="btn-actualizar-dashboard-top"
                  onClick={() => {
                    setTick((t) => t + 1);
                    cargarDashboard();
                    cargarRendimiento();
                    revisarNotificacionesPeriodicas();
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  title="Actualizar métricas"
                >
                  <RefreshCw size={16} className={cargandoDashboard ? "animate-spin" : ""} />
                </button>
              </div>
            </div>

            {/* Banner de alerta si algún mensajero alcanzó el límite de horas */}
            {notificaciones.some((n) => !n.leida && n.tipo === "limite_horas") && (
              <div
                id="banner-alerta-limite-dashboard"
                onClick={() => setModalNotificacionesAbierto(true)}
                className="bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-amber-500/20 border border-amber-300/40 rounded-xl p-3.5 flex items-center justify-between gap-3 text-white cursor-pointer hover:bg-amber-500/25 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs font-bold">
                    <AlertTriangle size={19} />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-amber-200">
                      Aviso de Control de Horas: Límite diario predefinido alcanzado
                    </h4>
                    <p className="text-[11px] text-slate-200 mt-0.5">
                      Se detectaron mensajeros que cumplieron el límite máximo de jornada. Haz clic para revisar los detalles y coordinar relevos.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg shadow-xs flex items-center gap-1">
                    Ver Alertas
                    <ChevronRight size={13} />
                  </span>
                </div>
              </div>
            )}

            {/* Sub-selector de vista: Todo / Solo Gráficas / Desglose Operativo */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
                <button
                  type="button"
                  id="btn-subvista-todo"
                  onClick={() => setSubVistaDashboard("todo")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    subVistaDashboard === "todo"
                      ? "bg-white text-[#123E8F] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Layers size={13} />
                  <span>Vista Unificada (Todo)</span>
                </button>
                <button
                  type="button"
                  id="btn-subvista-graficas"
                  onClick={() => setSubVistaDashboard("graficas")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    subVistaDashboard === "graficas"
                      ? "bg-white text-[#123E8F] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <BarChart3 size={13} />
                  <span>Gráficas & Analítica</span>
                </button>
                <button
                  type="button"
                  id="btn-subvista-operativo"
                  onClick={() => setSubVistaDashboard("operativo")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    subVistaDashboard === "operativo"
                      ? "bg-white text-[#123E8F] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Clock size={13} />
                  <span>Desglose Operativo</span>
                </button>
              </div>

              {dashboardData && (
                <div className="text-xs text-slate-500 font-medium flex items-center gap-3">
                  <span>
                    Total: <strong className="text-slate-700">{dashboardData.totalEntregas}</strong> despachos
                  </span>
                  <span>·</span>
                  <span>
                    Horas: <strong className="text-slate-700">{dashboardData.totalHoras.toFixed(1)} h</strong>
                  </span>
                  <span>·</span>
                  <span>
                    Liquidación: <strong className="text-emerald-600 font-bold">{moneda(dashboardData.totalMonto)}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* SECCIÓN 1: GRÁFICAS Y ANALÍTICA INTERACTIVA */}
            {(subVistaDashboard === "todo" || subVistaDashboard === "graficas") && (
              <div id="seccion-graficas-dashboard" className="w-full">
                <AdminDashboardCharts
                  metrics={dashboardData}
                  cargando={cargandoDashboard}
                  onRefresh={() => {
                    setTick((t) => t + 1);
                    cargarDashboard();
                    cargarRendimiento();
                  }}
                />
              </div>
            )}

            {/* SECCIÓN 2: DESGLOSE OPERATIVO DE RENDIMIENTO */}
            {(subVistaDashboard === "todo" || subVistaDashboard === "operativo") && (
              <div
                id="seccion-desglose-operativo"
                className="bg-white p-5 rounded-2xl border border-[#E1E6EF] shadow-xs flex flex-col gap-4 mt-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0A2861] font-['Space_Grotesk'] m-0 flex items-center gap-2">
                      <Activity size={17} className="text-[#123E8F]" />
                      Desglose Operativo de Rendimiento
                    </h3>
                    <p className="text-xs text-[#6B7280] m-0 mt-0.5">
                      Consulta la productividad individual con opción de generar su reporte PDF oficial
                    </p>
                  </div>

                  <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
                    <button
                      type="button"
                      id="rendimiento-tab-mensajeros"
                      onClick={() => setRendimientoVista("mensajeros")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md transition-colors cursor-pointer ${
                        rendimientoVista === "mensajeros"
                          ? "bg-[#123E8F] text-white shadow-xs"
                          : "text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      <Users size={13} />
                      <span>Mensajeros ({dashboardData?.horasPorMensajero?.length || 0})</span>
                    </button>
                    <button
                      type="button"
                      id="rendimiento-tab-clientes"
                      onClick={() => setRendimientoVista("clientes")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md transition-colors cursor-pointer ${
                        rendimientoVista === "clientes"
                          ? "bg-[#123E8F] text-white shadow-xs"
                          : "text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      <Building2 size={13} />
                      <span>Clientes ({dashboardData?.horasPorCliente?.length || 0})</span>
                    </button>
                    <button
                      type="button"
                      id="rendimiento-tab-total"
                      onClick={() => setRendimientoVista("total")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md transition-colors cursor-pointer ${
                        rendimientoVista === "total"
                          ? "bg-[#0A2861] text-white shadow-xs"
                          : "text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      <span>∑ Totalizar Plataforma</span>
                    </button>
                  </div>
                </div>

                {/* Vista: Mensajeros con botón de Reporte PDF individual */}
                {rendimientoVista === "mensajeros" && (
                  <div>
                    {cargando && <div style={emptyStyle}>Cargando rendimiento de mensajeros…</div>}
                    {!cargando && (!dashboardData?.horasPorMensajero || dashboardData.horasPorMensajero.length === 0) && (
                      <div style={emptyStyle}>No hay actividad de mensajeros registrada aún.</div>
                    )}
                    {!cargando && dashboardData?.horasPorMensajero && dashboardData.horasPorMensajero.length > 0 && (
                      <div className={modoAncho ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" : "flex flex-col gap-2.5"}>
                        {dashboardData.horasPorMensajero.map((m) => {
                          const ent = dashboardData.todasEntregas?.filter((e) => e.usuario === m.usuario) || [];
                          const totalMin = ent.reduce((s, e) => s + (e.duracionMin || 0), 0);
                          const promMin = ent.length > 0 ? Math.round(totalMin / ent.length) : 0;
                          return (
                            <div
                              key={m.usuario}
                              id={`admin-rendimiento-card-${m.usuario}`}
                              style={cardStyle}
                              className="hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                            >
                              <div>
                                <div style={cardTitle} className="justify-between items-start">
                                  <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-lg bg-blue-50 text-[#123E8F]">
                                      <Users size={16} />
                                    </div>
                                    <div>
                                      <span className="font-bold text-[#0A2861] block leading-tight">
                                        {m.nombre}
                                      </span>
                                      <span className="text-[11px] font-mono text-gray-500">
                                        @{m.usuario}
                                      </span>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                                    Activo
                                  </span>
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
                                  <Metric label="Horas trabajadas" valor={`${m.horas.toFixed(1)} h`} />
                                  <Metric label="Entregas hechas" valor={m.entregas} />
                                  <Metric label="Prom. por entrega" valor={`${promMin} min`} />
                                  <Metric label="Total a liquidar" valor={moneda(m.monto)} />
                                </div>
                              </div>

                              {/* Botón directo para generar Reporte PDF para este mensajero */}
                              <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between">
                                <span className="text-[11px] text-slate-400">
                                  Liquidación: {moneda(m.monto)} COP
                                </span>
                                <button
                                  type="button"
                                  id={`btn-reporte-pdf-rendimiento-${m.usuario}`}
                                  onClick={() => {
                                    setMensajeroReporteSeleccionado(m.usuario);
                                    setModalReporteAbierto(true);
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#EEF3FC] hover:bg-[#DDE9FA] text-[#123E8F] border border-blue-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                                  title={`Generar reporte PDF para ${m.nombre}`}
                                >
                                  <FileText size={13} />
                                  <span>Reporte PDF</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Vista: Clientes */}
                {rendimientoVista === "clientes" && (
                  <div>
                    {(!dashboardData?.horasPorCliente || dashboardData.horasPorCliente.length === 0) && (
                      <div style={emptyStyle}>No hay actividad con clientes registrada aún.</div>
                    )}
                    {dashboardData?.horasPorCliente && dashboardData.horasPorCliente.length > 0 && (
                      <div className={modoAncho ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" : "flex flex-col gap-2.5"}>
                        {dashboardData.horasPorCliente.map((c) => {
                          const ent = dashboardData.todasEntregas?.filter((e) => e.cliente === c.cliente) || [];
                          const totalMin = ent.reduce((s, e) => s + (e.duracionMin || 0), 0);
                          const promMin = ent.length > 0 ? Math.round(totalMin / ent.length) : 0;
                          return (
                            <div
                              key={c.cliente}
                              id={`admin-rendimiento-cliente-${c.cliente}`}
                              style={cardStyle}
                              className="hover:border-blue-300 hover:shadow-md transition-all"
                            >
                              <div style={cardTitle} className="justify-between items-start">
                                <div className="flex items-center gap-2">
                                  <div className="p-1.5 rounded-lg bg-blue-50 text-[#123E8F]">
                                    <Building2 size={16} />
                                  </div>
                                  <div>
                                    <span className="font-bold text-[#0A2861] block leading-tight">
                                      {c.cliente}
                                    </span>
                                    <span className="text-[11px] font-semibold text-emerald-700">
                                      Tarifa: {moneda(c.tarifa)}/h
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
                                <Metric label="Horas contratadas" valor={`${c.horas.toFixed(1)} h`} />
                                <Metric label="Entregas recibidas" valor={ent.length} />
                                <Metric label="Promedio entrega" valor={`${promMin} min`} />
                                <Metric label="Total facturado" valor={moneda(c.monto)} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Vista: Totalizar Plataforma */}
                {rendimientoVista === "total" && dashboardData && (
                  <div
                    id="admin-rendimiento-total-consolidado"
                    className="bg-[#0A2861] text-white p-6 rounded-2xl shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-blue-800/60">
                      <div className="flex items-center gap-2">
                        <BarChart3 size={20} className="text-amber-400" />
                        <span className="font-bold text-base font-['Space_Grotesk'] text-white">
                          Consolidado Total de Rendimiento (Plataforma General)
                        </span>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                        ∑ Todos los turnos y despachos
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white/10 p-3.5 rounded-xl backdrop-blur-xs">
                        <span className="text-xs text-blue-200 block">Horas Totales Trabajadas</span>
                        <span className="text-2xl font-bold font-['Space_Grotesk'] text-white mt-1 block">
                          {dashboardData.totalHoras.toFixed(1)} h
                        </span>
                        <span className="text-[11px] text-blue-300">En todos los turnos</span>
                      </div>

                      <div className="bg-white/10 p-3.5 rounded-xl backdrop-blur-xs">
                        <span className="text-xs text-blue-200 block">Entregas Despachadas</span>
                        <span className="text-2xl font-bold font-['Space_Grotesk'] text-white mt-1 block">
                          {dashboardData.totalEntregas}
                        </span>
                        <span className="text-[11px] text-blue-300">Total global</span>
                      </div>

                      <div className="bg-white/10 p-3.5 rounded-xl backdrop-blur-xs">
                        <span className="text-xs text-blue-200 block">Promedio Minutos / Entrega</span>
                        <span className="text-2xl font-bold font-['Space_Grotesk'] text-amber-300 mt-1 block">
                          {dashboardData.promedioMinPorEntrega} min
                        </span>
                        <span className="text-[11px] text-blue-300">Tiempo de ciclo promedio</span>
                      </div>

                      <div className="bg-white/10 p-3.5 rounded-xl backdrop-blur-xs">
                        <span className="text-xs text-blue-200 block">Monto Total Liquidado</span>
                        <span className="text-2xl font-bold font-['Space_Grotesk'] text-emerald-300 mt-1 block">
                          {moneda(dashboardData.totalMonto)}
                        </span>
                        <span className="text-[11px] text-blue-300">Horas * tarifas</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* PESTAÑA: CALENDARIO DE ENTREGAS & AUDITORÍA              */}
        {/* ======================================================== */}
        {tab === "calendario" && (
          <div id="tab-content-calendario" className="w-full mt-2 flex flex-col gap-6">
            <AdminEntregasCalendario
              entregas={dashboardData?.todasEntregas || []}
              mensajeros={dashboardData?.listaMensajeros || []}
              clientes={dashboardData?.listaClientes || []}
              cargando={cargandoDashboard}
              onRefresh={() => {
                setTick((t) => t + 1);
                cargarDashboard();
                cargarRendimiento();
              }}
              onAbrirReporteMensajero={(u) => {
                setMensajeroReporteSeleccionado(u);
                setModalReporteAbierto(true);
              }}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* PESTAÑA: USUARIOS (MENSAJEROS Y ADMINISTRADORES) */}
        {/* ======================================================== */}
        {tab === "usuarios" && (
          <div id="tab-content-usuarios" style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            {mensajeExito && (
              <div style={successBanner} id="admin-success-banner">
                <CheckCircle2 size={14} className="inline mr-1 -mt-0.5" />
                {mensajeExito}
              </div>
            )}

            {/* Subfiltros de rol */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 6 }}>
                {[
                  ["todos", `Todos (${mensajeros.length + admins.length})`],
                  ["mensajeros", `Mensajeros (${mensajeros.length})`],
                  ["admins", `Admins (${admins.length})`],
                ].map(([fKey, fLabel]) => (
                  <button
                    key={fKey}
                    id={`filter-rol-${fKey}`}
                    onClick={() => setFiltroRol(fKey as any)}
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 11,
                      fontWeight: 600,
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: filtroRol === fKey ? `1px solid ${TOKENS.blue}` : `1px solid ${TOKENS.line}`,
                      background: filtroRol === fKey ? TOKENS.blue : "#fff",
                      color: filtroRol === fKey ? "#fff" : TOKENS.ink,
                      cursor: "pointer",
                    }}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>

              {!formUsuario && (
                <button
                  id="open-create-usuario-form-btn"
                  onClick={() => setFormUsuario(true)}
                  style={{
                    ...primaryBtnSm,
                    padding: "6px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <UserPlus size={14} />
                  Crear usuario
                </button>
              )}
            </div>

            {/* Formulario de creación de usuario */}
            {formUsuario && (
              <div
                id="create-usuario-form"
                style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: 10 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 14 }}>
                    Crear nuevo usuario
                  </span>
                  <X
                    id="close-usuario-form-btn"
                    size={16}
                    style={{ cursor: "pointer", color: TOKENS.muted }}
                    onClick={() => setFormUsuario(false)}
                  />
                </div>

                {/* Selector de tipo de usuario */}
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    id="select-tipo-mensajero"
                    onClick={() => setTipoUsuarioNuevo("mensajero")}
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 600,
                      fontFamily: "'Inter', sans-serif",
                      border: tipoUsuarioNuevo === "mensajero" ? `1.5px solid ${TOKENS.blue}` : `1px solid ${TOKENS.line}`,
                      background: tipoUsuarioNuevo === "mensajero" ? "#EEF3FC" : "#FAFBFD",
                      color: tipoUsuarioNuevo === "mensajero" ? TOKENS.blueDeep : TOKENS.muted,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <Bike size={14} />
                    Mensajero
                  </button>
                  <button
                    type="button"
                    id="select-tipo-admin"
                    onClick={() => setTipoUsuarioNuevo("admin")}
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 600,
                      fontFamily: "'Inter', sans-serif",
                      border: tipoUsuarioNuevo === "admin" ? `1.5px solid ${TOKENS.blue}` : `1px solid ${TOKENS.line}`,
                      background: tipoUsuarioNuevo === "admin" ? "#EEF3FC" : "#FAFBFD",
                      color: tipoUsuarioNuevo === "admin" ? TOKENS.blueDeep : TOKENS.muted,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <Shield size={14} />
                    Administrador
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input
                    id="input-usuario-nombres"
                    value={campoU.nombres}
                    onChange={(e) => setCampoU({ ...campoU, nombres: e.target.value })}
                    placeholder="Nombres"
                    style={inputStyle}
                  />
                  <input
                    id="input-usuario-apellidos"
                    value={campoU.apellidos}
                    onChange={(e) => setCampoU({ ...campoU, apellidos: e.target.value })}
                    placeholder="Apellidos"
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input
                    id="input-usuario-cedula"
                    value={campoU.cedula}
                    onChange={(e) => setCampoU({ ...campoU, cedula: e.target.value })}
                    placeholder="Cédula / Documento"
                    style={inputStyle}
                  />
                  <input
                    id="input-usuario-telefono"
                    value={campoU.telefono}
                    onChange={(e) => setCampoU({ ...campoU, telefono: e.target.value })}
                    placeholder="Teléfono"
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input
                    id="input-usuario-usuario"
                    value={campoU.usuario}
                    onChange={(e) => setCampoU({ ...campoU, usuario: e.target.value })}
                    placeholder="Usuario de acceso (ej. juan)"
                    style={inputStyle}
                  />
                  <input
                    id="input-usuario-password"
                    value={campoU.password}
                    onChange={(e) => setCampoU({ ...campoU, password: e.target.value })}
                    placeholder="Contraseña"
                    type="password"
                    style={inputStyle}
                  />
                </div>

                {errorUsuario && (
                  <div
                    id="error-usuario-message"
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 12,
                      color: TOKENS.red,
                      background: TOKENS.redBg,
                      padding: "6px 8px",
                      borderRadius: 6,
                    }}
                  >
                    {errorUsuario}
                  </div>
                )}

                <button
                  id="save-usuario-btn"
                  onClick={crearUsuario}
                  disabled={guardandoUsuario}
                  style={{
                    ...primaryBtnSm,
                    opacity: guardandoUsuario ? 0.6 : 1,
                  }}
                >
                  {guardandoUsuario
                    ? "Guardando…"
                    : tipoUsuarioNuevo === "admin"
                    ? "Guardar Administrador"
                    : "Guardar Mensajero"}
                </button>
              </div>
            )}

            {cargando && <div style={emptyStyle}>Cargando lista de usuarios…</div>}

            {/* Administradores (si filtro incluye admins) */}
            {!cargando && (filtroRol === "todos" || filtroRol === "admins") && admins.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
                <div
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 11,
                    fontWeight: 700,
                    color: TOKENS.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Shield size={12} color={TOKENS.blue} />
                  Administradores ({admins.length})
                </div>

                <div className={modoAncho ? "grid grid-cols-1 md:grid-cols-2 gap-3" : "flex flex-col gap-2.5"}>
                  {admins.map((adminUser) => (
                    <div
                      key={`admin-${adminUser}`}
                      id={`admin-card-${adminUser}`}
                      style={{
                        ...cardStyle,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderLeft: `3px solid ${TOKENS.blue}`,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="bg-[#123E8F]/10 p-2 rounded-lg">
                          <Shield size={16} color={TOKENS.blue} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 600,
                              fontSize: 13.5,
                              color: TOKENS.ink,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            @{adminUser}
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                background: "#EEF3FC",
                                color: TOKENS.blueDeep,
                                padding: "2px 6px",
                                borderRadius: 4,
                                textTransform: "uppercase",
                              }}
                            >
                              Admin
                            </span>
                          </div>
                          <div
                            style={{
                              fontFamily: "'Inter', sans-serif",
                              fontSize: 11.5,
                              color: TOKENS.muted,
                              marginTop: 1,
                            }}
                          >
                            Control total de la plataforma
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                          id={`edit-admin-btn-${adminUser}`}
                          onClick={() => {
                            setUsuarioAEditar({
                              usuario: adminUser,
                              tipo: "admin",
                              nombres: "",
                              apellidos: "",
                              cedula: "",
                              telefono: "",
                              nuevoPassword: "",
                            });
                            setErrorUsuarioEdit(null);
                          }}
                          style={{
                            background: "#EEF3FC",
                            border: "none",
                            color: TOKENS.blueDeep,
                            cursor: "pointer",
                            padding: "6px 8px",
                            borderRadius: 6,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11.5,
                            fontWeight: 600,
                          }}
                          title={`Modificar contraseña de administrador @${adminUser}`}
                        >
                          <Pencil size={13} />
                          <span className="hidden sm:inline">Editar</span>
                        </button>

                        <button
                          id={`delete-admin-btn-${adminUser}`}
                          onClick={() =>
                            setUsuarioAEliminar({
                              usuario: adminUser,
                              tipo: "admin",
                              nombre: `Administrador @${adminUser}`,
                            })
                          }
                          style={{
                            background: "transparent",
                            border: "none",
                            color: TOKENS.red,
                            cursor: "pointer",
                            padding: "6px",
                            borderRadius: 6,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11.5,
                            fontWeight: 600,
                          }}
                          title={`Eliminar administrador @${adminUser}`}
                        >
                          <Trash2 size={15} />
                          <span className="hidden sm:inline">Eliminar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mensajeros (si filtro incluye mensajeros) */}
            {!cargando && (filtroRol === "todos" || filtroRol === "mensajeros") && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
                <div
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 11,
                    fontWeight: 700,
                    color: TOKENS.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Bike size={12} color={TOKENS.blue} />
                  Mensajeros ({mensajeros.length})
                </div>

                {mensajeros.length === 0 ? (
                  <div style={emptyStyle} id="empty-mensajeros-msg">
                    Aún no hay mensajeros registrados.
                  </div>
                ) : (
                  <div className={modoAncho ? "grid grid-cols-1 md:grid-cols-2 gap-3" : "flex flex-col gap-2.5"}>
                    {mensajeros.map((m) => (
                      <div
                        key={m.usuario}
                        id={`mensajero-card-${m.usuario}`}
                        style={{
                          ...cardStyle,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="bg-[#123E8F]/10 p-2 rounded-lg">
                            <Users size={16} color={TOKENS.blue} />
                          </div>
                          <div>
                            <div
                              style={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 600,
                                fontSize: 13.5,
                                color: TOKENS.ink,
                              }}
                            >
                              {m.nombres ? `${m.nombres} ${m.apellidos || ""}` : m.usuario}
                            </div>
                            <div
                              style={{
                                fontFamily: "'Inter', sans-serif",
                                fontSize: 11.5,
                                color: TOKENS.muted,
                                marginTop: 2,
                              }}
                            >
                              Usuario: <span className="font-semibold text-slate-700">@{m.usuario}</span>
                              {m.cedula ? ` · CC ${m.cedula}` : ""}
                              {m.telefono ? ` · Tel: ${m.telefono}` : ""}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button
                            id={`edit-mensajero-btn-${m.usuario}`}
                            onClick={() => {
                              setUsuarioAEditar({
                                usuario: m.usuario,
                                tipo: "mensajero",
                                nombres: m.nombres || "",
                                apellidos: m.apellidos || "",
                                cedula: m.cedula || "",
                                telefono: m.telefono || "",
                                nuevoPassword: "",
                              });
                              setErrorUsuarioEdit(null);
                            }}
                            style={{
                              background: "#EEF3FC",
                              border: "none",
                              color: TOKENS.blueDeep,
                              cursor: "pointer",
                              padding: "6px 8px",
                              borderRadius: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 11.5,
                              fontWeight: 600,
                            }}
                            title={`Modificar datos de @${m.usuario}`}
                          >
                            <Pencil size={13} />
                            <span className="hidden sm:inline">Editar</span>
                          </button>

                          <button
                            id={`delete-mensajero-btn-${m.usuario}`}
                            onClick={() =>
                              setUsuarioAEliminar({
                                usuario: m.usuario,
                                tipo: "mensajero",
                                nombre: m.nombres ? `${m.nombres} ${m.apellidos || ""}` : m.usuario,
                              })
                            }
                            style={{
                              background: "transparent",
                              border: "none",
                              color: TOKENS.red,
                              cursor: "pointer",
                              padding: "6px",
                              borderRadius: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 11.5,
                              fontWeight: 600,
                            }}
                            title={`Eliminar usuario @${m.usuario}`}
                          >
                            <Trash2 size={15} />
                            <span className="hidden sm:inline">Eliminar</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* PESTAÑA: CLIENTES */}
        {/* ======================================================== */}
        {tab === "clientes" && (
          <div id="tab-content-clientes" style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            {mensajeExito && (
              <div style={successBanner} id="client-success-banner">
                <CheckCircle2 size={14} className="inline mr-1 -mt-0.5" />
                {mensajeExito}
              </div>
            )}

            {!formCliente && (
              <button
                id="open-create-client-btn"
                onClick={() => setFormCliente(true)}
                style={primaryBtn}
              >
                <Building2 size={16} style={{ marginRight: 6 }} />
                Crear cliente
              </button>
            )}

            {formCliente && (
              <div
                id="create-client-form"
                style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: 8 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 14 }}>
                    Nuevo cliente
                  </span>
                  <X
                    id="close-client-form-btn"
                    size={16}
                    style={{ cursor: "pointer", color: TOKENS.muted }}
                    onClick={() => setFormCliente(false)}
                  />
                </div>

                <input
                  id="input-client-name"
                  value={campoC.nombre}
                  onChange={(e) => setCampoC({ ...campoC, nombre: e.target.value })}
                  placeholder="Nombre del cliente o empresa"
                  style={inputStyle}
                />
                <input
                  id="input-client-rate"
                  value={campoC.tarifa}
                  onChange={(e) => setCampoC({ ...campoC, tarifa: e.target.value })}
                  placeholder="Tarifa por hora en COP (ej. 14000)"
                  type="number"
                  style={inputStyle}
                />

                {errorCliente && (
                  <div
                    id="error-client-msg"
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 12,
                      color: TOKENS.red,
                      background: TOKENS.redBg,
                      padding: "6px 8px",
                      borderRadius: 6,
                    }}
                  >
                    {errorCliente}
                  </div>
                )}

                <button id="save-client-btn" onClick={crearCliente} style={primaryBtnSm}>
                  Guardar cliente
                </button>
              </div>
            )}

            {cargando && <div style={emptyStyle}>Cargando clientes…</div>}
            {!cargando && Object.keys(clientes).length === 0 && (
              <div style={emptyStyle} id="empty-clients-msg">
                Aún no has creado ningún cliente.
              </div>
            )}
            {!cargando && Object.keys(clientes).length > 0 && (
              <div className={modoAncho ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" : "flex flex-col gap-2.5"}>
                {Object.entries(clientes).map(([nombreC, d]) => {
                  const clienteData = d as Cliente;
                  return (
                    <div key={nombreC} id={`client-card-${nombreC.replace(/\s+/g, "-").toLowerCase()}`} style={cardStyle}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="bg-[#123E8F]/10 p-2 rounded-lg">
                            <Building2 size={16} color={TOKENS.blue} />
                          </div>
                          <div>
                            <div
                              style={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 600,
                                fontSize: 13.5,
                                color: TOKENS.ink,
                              }}
                            >
                              {nombreC}
                            </div>
                            <div
                              style={{
                                fontFamily: "'Inter', sans-serif",
                                fontSize: 12,
                                color: TOKENS.blueDeep,
                                fontWeight: 600,
                                marginTop: 2,
                              }}
                            >
                              {moneda(clienteData.tarifaHora || 0)} / hora
                            </div>
                          </div>
                        </div>

                        {/* Botones Acciones Cliente */}
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button
                            id={`edit-client-btn-${nombreC.replace(/\s+/g, "-").toLowerCase()}`}
                            onClick={() => {
                              setClienteAEditar({
                                nombreOriginal: nombreC,
                                nombre: nombreC,
                                tarifa: String(clienteData.tarifaHora || 0),
                              });
                              setErrorClienteEdit(null);
                            }}
                            style={{
                              background: "#EEF3FC",
                              border: "none",
                              color: TOKENS.blueDeep,
                              cursor: "pointer",
                              padding: "6px 8px",
                              borderRadius: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 11.5,
                              fontWeight: 600,
                            }}
                            title={`Modificar cliente ${nombreC}`}
                          >
                            <Pencil size={13} />
                            <span className="hidden sm:inline">Editar</span>
                          </button>

                          <button
                            id={`delete-client-btn-${nombreC.replace(/\s+/g, "-").toLowerCase()}`}
                            onClick={() => setClienteAEliminar(nombreC)}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: TOKENS.red,
                              cursor: "pointer",
                              padding: "6px",
                              borderRadius: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 11.5,
                              fontWeight: 600,
                            }}
                            title={`Eliminar cliente ${nombreC}`}
                          >
                            <Trash2 size={15} />
                            <span className="hidden sm:inline">Eliminar</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* PESTAÑA: PAGOS POR USUARIO CON CLIENTES TRABAJADOS */}
        {/* ======================================================== */}
        {tab === "pagos" && (
          <div id="tab-content-pagos" style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Selector de fechas en calendario para liquidar */}
            <div
              id="pagos-date-picker-bar"
              style={{
                borderRadius: 12,
                padding: "14px 16px",
                background: "#FFFFFF",
                border: `1px solid ${TOKENS.line}`,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-blue-50 text-[#123E8F]">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 m-0">
                      Fechas a liquidar
                    </h3>
                    <p className="text-xs text-slate-500 m-0">
                      Selecciona en el calendario el período a calcular
                    </p>
                  </div>
                </div>

                {/* Badge de estado del filtro */}
                {(pagoFechaInicio || pagoFechaFin) ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                      Liquidando: {pagoFechaInicio || "Inicio"} → {pagoFechaFin || "Fin"}
                    </span>
                    <button
                      type="button"
                      id="btn-limpiar-filtro-fechas"
                      onClick={() => {
                        setPagoFechaInicio("");
                        setPagoFechaFin("");
                      }}
                      className="text-xs text-red-600 hover:text-red-700 font-medium underline cursor-pointer bg-transparent border-none p-0"
                    >
                      Limpiar
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    Mostrando histórico acumulado
                  </span>
                )}
              </div>

              {/* Controles de calendario y botones de acceso rápido */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Fecha inicial (Desde):
                  </label>
                  <input
                    type="date"
                    id="input-fecha-inicio-pago"
                    value={pagoFechaInicio}
                    onChange={(e) => setPagoFechaInicio(e.target.value)}
                    style={{
                      ...inputStyle,
                      width: "100%",
                      fontSize: 12.5,
                      padding: "7px 10px",
                    }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Fecha final (Hasta):
                  </label>
                  <input
                    type="date"
                    id="input-fecha-fin-pago"
                    value={pagoFechaFin}
                    onChange={(e) => setPagoFechaFin(e.target.value)}
                    style={{
                      ...inputStyle,
                      width: "100%",
                      fontSize: 12.5,
                      padding: "7px 10px",
                    }}
                  />
                </div>

                {/* Accesos rápidos de período */}
                <div className="lg:col-span-2 flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    id="btn-filtro-hoy"
                    onClick={() => {
                      const hoy = new Date().toISOString().split("T")[0];
                      setPagoFechaInicio(hoy);
                      setPagoFechaFin(hoy);
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    id="btn-filtro-semana"
                    onClick={() => {
                      const d = new Date();
                      const diaSemana = d.getDay(); // 0 domingo, 1 lunes...
                      const diffLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
                      const lunes = new Date(d);
                      lunes.setDate(d.getDate() + diffLunes);
                      const hoyStr = d.toISOString().split("T")[0];
                      const lunesStr = lunes.toISOString().split("T")[0];
                      setPagoFechaInicio(lunesStr);
                      setPagoFechaFin(hoyStr);
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
                  >
                    Esta semana
                  </button>
                  <button
                    type="button"
                    id="btn-filtro-mes"
                    onClick={() => {
                      const d = new Date();
                      const inicioMes = new Date(d.getFullYear(), d.getMonth(), 1);
                      const finMes = new Date(d.getFullYear(), d.getMonth() + 1, 0);
                      setPagoFechaInicio(inicioMes.toISOString().split("T")[0]);
                      setPagoFechaFin(finMes.toISOString().split("T")[0]);
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
                  >
                    Este mes
                  </button>
                  {(pagoFechaInicio || pagoFechaFin) && (
                    <button
                      type="button"
                      id="btn-filtro-todo"
                      onClick={() => {
                        setPagoFechaInicio("");
                        setPagoFechaFin("");
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors"
                    >
                      Todo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Tarjeta de resumen global */}
            <div
              id="pagos-global-summary"
              style={{
                borderRadius: 12,
                padding: "12px 14px",
                background: "#FAFBFD",
                border: `1px solid ${TOKENS.line}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: TOKENS.muted, textTransform: "uppercase" }}>
                  Total a liquidar {pagoFechaInicio || pagoFechaFin ? "(Período filtrado)" : "en plataforma"}
                </div>
                <div
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: 20,
                    fontWeight: 700,
                    color: TOKENS.blueDeep,
                    marginTop: 2,
                  }}
                >
                  {moneda(totalMontoGlobal)} COP
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: TOKENS.muted, textTransform: "uppercase" }}>
                  Horas trabajadas
                </div>
                <div
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: 16,
                    fontWeight: 700,
                    color: TOKENS.ink,
                    marginTop: 2,
                  }}
                >
                  {totalHorasGlobal.toFixed(1)} h
                </div>
              </div>
            </div>

            {cargando && <div style={emptyStyle}>Calculando liquidaciones por usuario…</div>}

            {!cargando && pagosPorUsuario.length === 0 && (
              <div style={emptyStyle} id="empty-pagos-msg">
                Aún no hay horas trabajadas ni turnos registrados por los mensajeros.
              </div>
            )}

            {!cargando && pagosPorUsuario.length > 0 && (
              <div className={modoAncho ? "grid grid-cols-1 lg:grid-cols-2 gap-4" : "flex flex-col gap-3"}>
                {pagosPorUsuario.map((p) => {
                  const abierta = !!carpetasAbiertas[p.usuario];
                  const nombreMostrar = p.nombres
                    ? `${p.nombres} ${p.apellidos || ""}`
                    : p.usuario;

                  return (
                    <div
                      key={p.usuario}
                      id={`pago-usuario-card-${p.usuario}`}
                      style={{
                        ...cardStyle,
                        padding: 14,
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                    {/* Encabezado del usuario */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="bg-[#123E8F]/10 p-2.5 rounded-lg">
                          <Users size={18} color={TOKENS.blue} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 700,
                              fontSize: 14.5,
                              color: TOKENS.ink,
                            }}
                          >
                            {nombreMostrar}
                          </div>
                          <div
                            style={{
                              fontFamily: "'Inter', sans-serif",
                              fontSize: 11.5,
                              color: TOKENS.muted,
                              marginTop: 1,
                            }}
                          >
                            @{p.usuario}
                            {p.cedula ? ` · CC ${p.cedula}` : ""}
                            {p.telefono ? ` · Tel ${p.telefono}` : ""}
                          </div>
                        </div>
                      </div>

                      {/* Acciones de la tarjeta: Reporte PDF y Copiar liquidación */}
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                          type="button"
                          id={`btn-reporte-pdf-${p.usuario}`}
                          onClick={() => {
                            setMensajeroReporteSeleccionado(p.usuario);
                            setModalReporteAbierto(true);
                          }}
                          style={{
                            background: "#EEF3FC",
                            border: "1px solid #BFDBFE",
                            color: "#123E8F",
                            padding: "5px 8px",
                            borderRadius: 6,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 600,
                            transition: "all 0.15s ease",
                          }}
                          title="Generar e imprimir reporte oficial en PDF"
                        >
                          <FileText size={13} />
                          <span>Reporte PDF</span>
                        </button>

                        <button
                          type="button"
                          id={`btn-copiar-pago-${p.usuario}`}
                          onClick={() => copiarLiquidacion(p)}
                          style={{
                            background: copiadoUsuario === p.usuario ? TOKENS.greenBg : "#FAFBFD",
                            border: `1px solid ${copiadoUsuario === p.usuario ? TOKENS.green : TOKENS.line}`,
                            color: copiadoUsuario === p.usuario ? TOKENS.green : TOKENS.muted,
                            padding: "5px 8px",
                            borderRadius: 6,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 600,
                            transition: "all 0.15s ease",
                          }}
                          title="Copiar resumen para WhatsApp"
                        >
                          {copiadoUsuario === p.usuario ? (
                            <>
                              <Check size={13} color={TOKENS.green} />
                              <span>¡Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Métricas del usuario */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr",
                        gap: 8,
                        background: "#F8FAFC",
                        padding: "10px 12px",
                        borderRadius: 8,
                      }}
                    >
                      <Metric label="Horas trabajadas" valor={`${p.totalHoras.toFixed(1)} h`} />
                      <Metric label="Total a liquidar" valor={moneda(p.totalMonto)} />
                      <Metric label="Clientes" valor={p.clientes.length} />
                    </div>

                    {/* ======================================================== */}
                    {/* SUB CARPETA DESPLEGABLE DE CLIENTES TRABAJADOS */}
                    {/* ======================================================== */}
                    <div
                      id={`subcarpeta-container-${p.usuario}`}
                      style={{
                        border: `1px solid ${abierta ? TOKENS.blue : TOKENS.line}`,
                        borderRadius: 10,
                        overflow: "hidden",
                        transition: "border-color 0.2s ease",
                      }}
                    >
                      {/* Pestaña / Encabezado de la subcarpeta */}
                      <button
                        id={`btn-toggle-carpeta-${p.usuario}`}
                        type="button"
                        onClick={() => toggleCarpeta(p.usuario)}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          background: abierta ? "#F1F5FD" : "#FAFBFD",
                          border: "none",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          textAlign: "left",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {abierta ? (
                            <FolderOpen size={16} color={TOKENS.blue} />
                          ) : (
                            <Folder size={16} color={TOKENS.muted} />
                          )}
                          <div>
                            <span
                              style={{
                                fontFamily: "'Inter', sans-serif",
                                fontSize: 12.5,
                                fontWeight: 600,
                                color: abierta ? TOKENS.blueDeep : TOKENS.ink,
                              }}
                            >
                              Clientes trabajados ({p.clientes.length})
                            </span>
                            <span
                              style={{
                                display: "block",
                                fontSize: 11,
                                color: TOKENS.muted,
                              }}
                            >
                              {abierta ? "Clic para plegar detalles" : "Clic para desplegar clientes y turnos"}
                            </span>
                          </div>
                        </div>

                        {abierta ? (
                          <ChevronUp size={16} color={TOKENS.blue} />
                        ) : (
                          <ChevronDown size={16} color={TOKENS.muted} />
                        )}
                      </button>

                      {/* Contenido desplegado de la subcarpeta */}
                      {abierta && (
                        <div
                          id={`subcarpeta-content-${p.usuario}`}
                          style={{
                            padding: "12px",
                            background: "#FFFFFF",
                            borderTop: `1px solid ${TOKENS.line}`,
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          {p.clientes.length === 0 ? (
                            <div
                              style={{
                                textAlign: "center",
                                padding: "14px",
                                color: TOKENS.muted,
                                fontSize: 12,
                                fontFamily: "'Inter', sans-serif",
                              }}
                            >
                              Este mensajero aún no tiene horas ni turnos registrados con ningún cliente.
                            </div>
                          ) : (
                            p.clientes.map((c) => (
                              <div
                                key={c.cliente}
                                id={`subcarpeta-cliente-${p.usuario}-${c.cliente.replace(/\s+/g, "-").toLowerCase()}`}
                                style={{
                                  padding: "10px 12px",
                                  borderRadius: 8,
                                  background: "#F8FAFC",
                                  border: `1px solid ${TOKENS.line}`,
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 6,
                                }}
                              >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                    <Building2 size={14} color={TOKENS.blue} />
                                    <span
                                      style={{
                                        fontFamily: "'Inter', sans-serif",
                                        fontWeight: 600,
                                        fontSize: 13,
                                        color: TOKENS.ink,
                                      }}
                                    >
                                      {c.cliente}
                                    </span>
                                  </div>
                                  <span
                                    style={{
                                      fontFamily: "'Space Grotesk', sans-serif",
                                      fontWeight: 700,
                                      fontSize: 13,
                                      color: TOKENS.blueDeep,
                                    }}
                                  >
                                    {moneda(c.monto)}
                                  </span>
                                </div>

                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    fontSize: 11.5,
                                    color: TOKENS.muted,
                                    fontFamily: "'Inter', sans-serif",
                                  }}
                                >
                                  <span>
                                    {c.horas.toFixed(1)} horas · Tarifa: {moneda(c.tarifa)}/h
                                  </span>
                                  <span
                                    style={{
                                      background: "#E2E8F0",
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      fontSize: 10.5,
                                      fontWeight: 600,
                                      color: "#334155",
                                    }}
                                  >
                                    {c.turnosCount} {c.turnosCount === 1 ? "turno" : "turnos"}
                                  </span>
                                </div>
                              </div>
                            ))
                          )}

                          {/* Pie de la subcarpeta */}
                          {p.clientes.length > 0 && (
                            <div
                              style={{
                                marginTop: 4,
                                paddingTop: 8,
                                borderTop: `1px dashed ${TOKENS.line}`,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                fontSize: 12,
                                fontFamily: "'Inter', sans-serif",
                              }}
                            >
                              <span style={{ color: TOKENS.muted, fontWeight: 500 }}>
                                Subtotal de liquidación:
                              </span>
                              <span style={{ fontWeight: 700, color: TOKENS.blueDeep }}>
                                {moneda(p.totalMonto)} COP
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* PESTAÑA: MAPA / UBICACIONES Y TURNOS EN TIEMPO REAL */}
        {/* ======================================================== */}
        {tab === "ubicaciones" && (
          <div id="tab-content-ubicaciones" style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Panel de Turnos Activos en Tiempo Real con Fotografía de Punto */}
            <div
              id="admin-turnos-activos-panel"
              style={{
                ...cardStyle,
                background: "#FAFBFD",
                border: "1.5px solid #BFDBFE",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#22C55E", animation: "pulse 2s infinite" }} />
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14, color: TOKENS.ink }}>
                    Turnos Activos en Tiempo Real (Firebase)
                  </span>
                </div>
                <span
                  style={{
                    background: turnosActivos.length > 0 ? "#DCFCE7" : "#F1F5F9",
                    color: turnosActivos.length > 0 ? "#15803D" : TOKENS.muted,
                    padding: "3px 10px",
                    borderRadius: 12,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {turnosActivos.length} {turnosActivos.length === 1 ? "mensajero en turno" : "mensajeros en turno"}
                </span>
              </div>

              {turnosActivos.length === 0 ? (
                <div style={{ ...emptyStyle, padding: "16px", background: "#fff", border: `1px dashed ${TOKENS.line}` }}>
                  No hay ningún mensajero con turno activo en este momento.
                </div>
              ) : (
                <div className={modoAncho ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" : "flex flex-col gap-3"}>
                  {turnosActivos.map(({ usuario, turno }) => (
                    <div
                      key={usuario}
                      id={`turno-activo-card-${usuario}`}
                      style={{
                        background: "#fff",
                        border: `1px solid ${TOKENS.line}`,
                        borderRadius: 10,
                        padding: 12,
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13.5, color: TOKENS.ink }}>
                            @{usuario}
                          </div>
                          <div style={{ fontSize: 12, color: TOKENS.blue, fontWeight: 600 }}>
                            Cliente: {turno.cliente || "Directo"}
                          </div>
                        </div>
                        <span style={{ fontSize: 11, color: TOKENS.muted }}>
                          Inició {tiempoDesde(turno.inicio)}
                        </span>
                      </div>

                      {/* Fotografía de comprobante del punto */}
                      {turno.fotoPunto ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            background: "#F8FAFC",
                            padding: 8,
                            borderRadius: 8,
                            border: "1px solid #E2E8F0",
                            cursor: "pointer",
                          }}
                          onClick={() =>
                            setFotoPuntoModal({
                              usuario,
                              cliente: turno.cliente,
                              foto: turno.fotoPunto!,
                            })
                          }
                          title="Clic para ver fotografía ampliada"
                        >
                          <img
                            src={turno.fotoPunto}
                            alt={`Foto del punto de ${usuario}`}
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: "cover",
                              borderRadius: 6,
                              border: "1px solid #CBD5E1",
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 11.5, fontWeight: 600, color: TOKENS.ink }}>
                              📷 Foto de Punto
                            </div>
                            <div style={{ fontSize: 10.5, color: TOKENS.blue, fontWeight: 500 }}>
                              Ver comprobante →
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize: 11, color: TOKENS.muted, fontStyle: "italic" }}>
                          Sin foto registrada
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              id="refresh-map-btn"
              onClick={cargarUbicaciones}
              style={{ ...dashedBtn, width: "100%", justifyContent: "center" }}
            >
              <RefreshCw size={13} style={{ marginRight: 6 }} />
              Actualizar mapa GPS · Se refresca automáticamente cada 20s
            </button>

            {cargando && <div style={emptyStyle}>Cargando coordenadas…</div>}
            {!cargando && ubicaciones.length === 0 && (
              <div style={emptyStyle} id="empty-ubicaciones-msg">
                Aún no hay mensajeros registrados.
              </div>
            )}
            {!cargando && ubicaciones.length > 0 && (
              <div className={modoAncho ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "flex flex-col gap-3"}>
                {ubicaciones.map(({ usuario, loc }) => (
                  <div
                    key={usuario}
                    id={`ubicacion-card-${usuario}`}
                    style={{ ...cardStyle, padding: 0, overflow: "hidden" }}
                  >
                    <div
                      style={{
                        padding: 12,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderBottom: `1px solid ${TOKENS.line}`,
                        background: "#FAFBFD",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <MapPin size={15} color={loc ? TOKENS.green : TOKENS.muted} />
                        <span
                          style={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 600,
                            fontSize: 13.5,
                            color: TOKENS.ink,
                          }}
                        >
                          @{usuario}
                        </span>
                      </div>
                      <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11.5, color: TOKENS.muted }}>
                        {loc ? tiempoDesde(loc.ts) : "sin reporte GPS"}
                      </div>
                    </div>
                    {loc ? (
                      <iframe
                        id={`iframe-gps-${usuario}`}
                        title={`Ubicación de ${usuario}`}
                        width="100%"
                        height="150"
                        style={{ border: 0, display: "block" }}
                        loading="lazy"
                        src={`https://maps.google.com/maps?q=${loc.lat},${loc.lng}&z=15&output=embed`}
                      />
                    ) : (
                      <div style={{ padding: "16px", textAlign: "center", color: TOKENS.muted, fontSize: 12 }}>
                        El mensajero no ha activado su GPS o no ha iniciado turno todavía.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Modal para ver fotografía del punto ampliada */}
            {fotoPuntoModal && (
              <div
                id="foto-punto-modal-overlay"
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: "rgba(15, 23, 42, 0.75)",
                  backdropFilter: "blur(4px)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 9999,
                  padding: 16,
                }}
                onClick={() => setFotoPuntoModal(null)}
              >
                <div
                  id="foto-punto-modal-card"
                  style={{
                    background: "#fff",
                    borderRadius: 16,
                    padding: 20,
                    maxWidth: 480,
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, color: TOKENS.ink }}>
                        Fotografía de Punto de Inicio
                      </div>
                      <div style={{ fontSize: 12, color: TOKENS.muted }}>
                        Mensajero: <strong>@{fotoPuntoModal.usuario}</strong> · Sede: <strong>{fotoPuntoModal.cliente}</strong>
                      </div>
                    </div>
                    <button
                      onClick={() => setFotoPuntoModal(null)}
                      style={{ ...iconBtn, padding: 6 }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div style={{ borderRadius: 12, overflow: "hidden", border: `1px solid ${TOKENS.line}`, background: "#000" }}>
                    <img
                      src={fotoPuntoModal.foto}
                      alt={`Foto del punto de ${fotoPuntoModal.usuario}`}
                      style={{ width: "100%", maxHeight: 380, objectFit: "contain", display: "block" }}
                    />
                  </div>

                  <button
                    onClick={() => setFotoPuntoModal(null)}
                    style={{ ...primaryBtnSm, justifyContent: "center" }}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL DE CONFIRMACIÓN: ELIMINAR USUARIO */}
        {/* ======================================================== */}
        {usuarioAEliminar && (
          <div
            id="modal-eliminar-usuario-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: 16,
            }}
          >
            <div
              id="modal-eliminar-usuario-card"
              style={{
                ...cardStyle,
                width: "100%",
                maxWidth: 360,
                backgroundColor: "#fff",
                borderRadius: 16,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="bg-red-50 p-2.5 rounded-full">
                  <AlertTriangle size={22} color={TOKENS.red} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: TOKENS.ink }}>
                    Eliminar usuario
                  </h3>
                  <span style={{ fontSize: 12, color: TOKENS.muted }}>
                    Esta acción no se puede deshacer
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 13, color: TOKENS.ink, lineHeight: 1.5 }}>
                ¿Estás seguro de que deseas eliminar al usuario{" "}
                <strong>@{usuarioAEliminar.usuario}</strong>
                {usuarioAEliminar.nombre ? ` (${usuarioAEliminar.nombre})` : ""}?
                <br />
                <span style={{ fontSize: 12, color: TOKENS.red, display: "block", marginTop: 6 }}>
                  Se eliminarán su cuenta de acceso, turnos registrados y entregas asociadas.
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  id="cancelar-eliminar-usuario-btn"
                  onClick={() => setUsuarioAEliminar(null)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    background: "#F8FAFC",
                    color: TOKENS.ink,
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  id="confirmar-eliminar-usuario-btn"
                  onClick={confirmarEliminarUsuario}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: "none",
                    background: TOKENS.red,
                    color: "#fff",
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL DE CONFIRMACIÓN: ELIMINAR CLIENTE */}
        {/* ======================================================== */}
        {clienteAEliminar && (
          <div
            id="modal-eliminar-cliente-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: 16,
            }}
          >
            <div
              id="modal-eliminar-cliente-card"
              style={{
                ...cardStyle,
                width: "100%",
                maxWidth: 360,
                backgroundColor: "#fff",
                borderRadius: 16,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="bg-red-50 p-2.5 rounded-full">
                  <AlertTriangle size={22} color={TOKENS.red} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: TOKENS.ink }}>
                    Eliminar cliente
                  </h3>
                  <span style={{ fontSize: 12, color: TOKENS.muted }}>
                    Confirmación requerida
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 13, color: TOKENS.ink, lineHeight: 1.5 }}>
                ¿Estás seguro de que deseas eliminar a <strong>{clienteAEliminar}</strong> de la lista de clientes?
                <br />
                <span style={{ fontSize: 12, color: TOKENS.muted, display: "block", marginTop: 6 }}>
                  Los turnos históricos previos se conservarán para las liquidaciones.
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  id="cancelar-eliminar-cliente-btn"
                  onClick={() => setClienteAEliminar(null)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    background: "#F8FAFC",
                    color: TOKENS.ink,
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  id="confirmar-eliminar-cliente-btn"
                  onClick={confirmarEliminarCliente}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: "none",
                    background: TOKENS.red,
                    color: "#fff",
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL: MODIFICAR USUARIO (MENSAJERO / ADMINISTRADOR) */}
        {/* ======================================================== */}
        {usuarioAEditar && (
          <div
            id="modal-editar-usuario-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: 16,
            }}
          >
            <div
              id="modal-editar-usuario-card"
              style={{
                ...cardStyle,
                width: "100%",
                maxWidth: 440,
                backgroundColor: "#fff",
                borderRadius: 16,
                padding: 22,
                display: "flex",
                flexDirection: "column",
                gap: 14,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="bg-blue-50 p-2.5 rounded-full">
                  <Pencil size={20} color={TOKENS.blueDeep} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: TOKENS.ink }}>
                    Modificar {usuarioAEditar.tipo === "admin" ? "Administrador" : "Mensajero"}
                  </h3>
                  <span style={{ fontSize: 12, color: TOKENS.muted }}>
                    Usuario: @{usuarioAEditar.usuario}
                  </span>
                </div>
              </div>

              {usuarioAEditar.tipo === "mensajero" ? (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Nombres:
                      </label>
                      <input
                        type="text"
                        id="edit-usuario-nombres"
                        value={usuarioAEditar.nombres}
                        onChange={(e) =>
                          setUsuarioAEditar({ ...usuarioAEditar, nombres: e.target.value })
                        }
                        style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                        placeholder="Nombres"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Apellidos:
                      </label>
                      <input
                        type="text"
                        id="edit-usuario-apellidos"
                        value={usuarioAEditar.apellidos}
                        onChange={(e) =>
                          setUsuarioAEditar({ ...usuarioAEditar, apellidos: e.target.value })
                        }
                        style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                        placeholder="Apellidos"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Cédula:
                      </label>
                      <input
                        type="text"
                        id="edit-usuario-cedula"
                        value={usuarioAEditar.cedula}
                        onChange={(e) =>
                          setUsuarioAEditar({ ...usuarioAEditar, cedula: e.target.value })
                        }
                        style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                        placeholder="No. Documento"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Teléfono:
                      </label>
                      <input
                        type="tel"
                        id="edit-usuario-telefono"
                        value={usuarioAEditar.telefono}
                        onChange={(e) =>
                          setUsuarioAEditar({ ...usuarioAEditar, telefono: e.target.value })
                        }
                        style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                        placeholder="Teléfono de contacto"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nueva contraseña (opcional):
                    </label>
                    <input
                      type="password"
                      id="edit-usuario-password"
                      value={usuarioAEditar.nuevoPassword}
                      onChange={(e) =>
                        setUsuarioAEditar({ ...usuarioAEditar, nuevoPassword: e.target.value })
                      }
                      style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                      placeholder="Dejar vacío para conservar la contraseña actual"
                    />
                    <span className="text-[10.5px] text-slate-400 mt-1 block">
                      Ingresa una clave únicamente si deseas cambiar la contraseña de acceso del usuario.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nueva contraseña del Administrador:
                    </label>
                    <input
                      type="password"
                      id="edit-admin-password"
                      value={usuarioAEditar.nuevoPassword}
                      onChange={(e) =>
                        setUsuarioAEditar({ ...usuarioAEditar, nuevoPassword: e.target.value })
                      }
                      style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                      placeholder="Mínimo 4 caracteres"
                    />
                    <span className="text-[10.5px] text-slate-400 mt-1 block">
                      Define la nueva clave de acceso para el administrador @{usuarioAEditar.usuario}.
                    </span>
                  </div>
                </div>
              )}

              {errorUsuarioEdit && (
                <div
                  id="error-editar-usuario-msg"
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 12,
                    color: TOKENS.red,
                    background: TOKENS.redBg,
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  {errorUsuarioEdit}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  id="cancelar-editar-usuario-btn"
                  onClick={() => {
                    setUsuarioAEditar(null);
                    setErrorUsuarioEdit(null);
                  }}
                  disabled={guardandoUsuarioEdit}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    background: "#F8FAFC",
                    color: TOKENS.ink,
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: guardandoUsuarioEdit ? "not-allowed" : "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  id="guardar-editar-usuario-btn"
                  onClick={guardarModificacionUsuario}
                  disabled={guardandoUsuarioEdit}
                  style={{
                    ...primaryBtn,
                    flex: 1,
                    padding: "10px",
                    fontSize: 13,
                    justifyContent: "center",
                    opacity: guardandoUsuarioEdit ? 0.7 : 1,
                  }}
                >
                  {guardandoUsuarioEdit ? "Guardando…" : "Guardar cambios"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL: MODIFICAR CLIENTE */}
        {/* ======================================================== */}
        {clienteAEditar && (
          <div
            id="modal-editar-cliente-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: 16,
            }}
          >
            <div
              id="modal-editar-cliente-card"
              style={{
                ...cardStyle,
                width: "100%",
                maxWidth: 420,
                backgroundColor: "#fff",
                borderRadius: 16,
                padding: 22,
                display: "flex",
                flexDirection: "column",
                gap: 14,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="bg-blue-50 p-2.5 rounded-full">
                  <Building2 size={20} color={TOKENS.blueDeep} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: TOKENS.ink }}>
                    Modificar Cliente
                  </h3>
                  <span style={{ fontSize: 12, color: TOKENS.muted }}>
                    {clienteAEditar.nombreOriginal}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nombre del cliente:
                  </label>
                  <input
                    type="text"
                    id="edit-cliente-nombre"
                    value={clienteAEditar.nombre}
                    onChange={(e) =>
                      setClienteAEditar({ ...clienteAEditar, nombre: e.target.value })
                    }
                    style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                    placeholder="Nombre del cliente o empresa"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tarifa por hora (COP):
                  </label>
                  <input
                    type="number"
                    id="edit-cliente-tarifa"
                    value={clienteAEditar.tarifa}
                    onChange={(e) =>
                      setClienteAEditar({ ...clienteAEditar, tarifa: e.target.value })
                    }
                    style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "8px 10px" }}
                    placeholder="Ej. 12000"
                    min="1"
                  />
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-800 leading-relaxed">
                  💡 <strong>Información importante:</strong> Si actualizas el nombre del cliente, los turnos y entregas históricas registradas se vincularán automáticamente al nuevo nombre para mantener la coherencia en liquidaciones y reportes.
                </div>
              </div>

              {errorClienteEdit && (
                <div
                  id="error-editar-cliente-msg"
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 12,
                    color: TOKENS.red,
                    background: TOKENS.redBg,
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  {errorClienteEdit}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  id="cancelar-editar-cliente-btn"
                  onClick={() => {
                    setClienteAEditar(null);
                    setErrorClienteEdit(null);
                  }}
                  disabled={guardandoClienteEdit}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    background: "#F8FAFC",
                    color: TOKENS.ink,
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: guardandoClienteEdit ? "not-allowed" : "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  id="guardar-editar-cliente-btn"
                  onClick={guardarModificacionCliente}
                  disabled={guardandoClienteEdit}
                  style={{
                    ...primaryBtn,
                    flex: 1,
                    padding: "10px",
                    fontSize: 13,
                    justifyContent: "center",
                    opacity: guardandoClienteEdit ? 0.7 : 1,
                  }}
                >
                  {guardandoClienteEdit ? "Guardando…" : "Guardar cambios"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL: GENERADOR DE REPORTE PDF POR MENSAJERO */}
        {/* ======================================================== */}
        <ModalReportePDF
          abierto={modalReporteAbierto}
          onCerrar={() => setModalReporteAbierto(false)}
          mensajeros={mensajeros}
          mensajeroInicial={mensajeroReporteSeleccionado}
          clientes={clientes}
        />

        {/* ======================================================== */}
        {/* MODAL: CENTRO DE NOTIFICACIONES Y CONTROL DE LÍMITES    */}
        {/* ======================================================== */}
        <AdminNotificacionesModal
          abierto={modalNotificacionesAbierto}
          onCerrar={() => setModalNotificacionesAbierto(false)}
          notificaciones={notificaciones}
          configuracion={configuracionNotif}
          onGuardarConfiguracion={async (cfg) => {
            await guardarConfiguracionNotificaciones(cfg);
            setConfiguracionNotif(cfg);
            await verificarYNotificarLimitesHoras(cfg.limiteHorasDiario);
            const lista = await leerNotificaciones();
            setNotificaciones(lista);
          }}
          onMarcarLeida={async (id) => {
            await marcarNotificacionLeida(id);
            setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)));
          }}
          onMarcarTodasLeidas={async () => {
            await marcarTodasNotificacionesLeidas();
            setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
          }}
          onEliminarNotificacion={async (id) => {
            await eliminarNotificacion(id);
            setNotificaciones((prev) => prev.filter((n) => n.id !== id));
          }}
          onLimpiarNotificaciones={async () => {
            await limpiarNotificaciones();
            setNotificaciones([]);
          }}
          onSimularPrueba={async (tipo) => {
            const nueva = await crearNotificacionPrueba(tipo);
            const lista = await leerNotificaciones();
            setNotificaciones(lista);
            setToastNotificacion(nueva);
            setTimeout(() => {
              setToastNotificacion((cur) => (cur?.id === nueva.id ? null : cur));
            }, 6000);
          }}
          onIrACalendario={() => {
            setTab("calendario");
          }}
          onIrAPagos={() => {
            setTab("pagos");
          }}
        />

        {/* Toast flotante para alertas en vivo */}
        <NotificacionToastBanner
          notificacion={toastNotificacion}
          onCerrar={() => setToastNotificacion(null)}
          onAbrirCentro={() => {
            setToastNotificacion(null);
            setModalNotificacionesAbierto(true);
          }}
        />

        {/* Modal de gestión de almacenamiento y limpieza semanal de fotos */}
        <AdminFotosModal
          abierto={modalFotosAbierto}
          onCerrar={() => setModalFotosAbierto(false)}
          onLimpiezaEjecutada={() => setTick((t) => t + 1)}
        />
      </div>
    </div>
  );
}
