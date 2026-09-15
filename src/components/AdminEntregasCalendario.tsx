import React, { useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  Users,
  Building2,
  Clock,
  MapPin,
  CreditCard,
  Printer,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Eye,
  ListFilter,
  Layers,
  ArrowRight,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { RawEntregaItem, MensajeroInfo, ClienteInfo } from "../types";
import { TOKENS, moneda } from "./Common";

interface Props {
  entregas: RawEntregaItem[];
  mensajeros: MensajeroInfo[];
  clientes: ClienteInfo[];
  cargando?: boolean;
  onRefresh?: () => void;
  onAbrirReporteMensajero?: (usuario: string) => void;
}

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// Normaliza fecha ISO a 'YYYY-MM-DD'
function extraerYMD(fechaStr?: string): string {
  if (!fechaStr) return "";
  if (fechaStr.length >= 10 && fechaStr.includes("-")) {
    return fechaStr.slice(0, 10);
  }
  try {
    const d = new Date(fechaStr);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dia = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${dia}`;
    }
  } catch {
    // fallback
  }
  return "";
}

// Formatea fecha en español legible: ej. "Martes, 15 de Septiembre de 2026"
function formatearFechaLegible(ymd: string): string {
  if (!ymd) return "";
  const parts = ymd.split("-");
  if (parts.length < 3) return ymd;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const fechaObj = new Date(y, m, d);

  const diasLargo = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const diaSemana = diasLargo[fechaObj.getDay()];
  const mesNombre = MESES[m] || "";

  return `${diaSemana}, ${d} de ${mesNombre} de ${y}`;
}

// Formatea hora de una fecha ISO: ej. "02:45 PM"
function formatearHora(fechaIso?: string): string {
  if (!fechaIso) return "--:--";
  try {
    const d = new Date(fechaIso);
    if (isNaN(d.getTime())) return "--:--";
    return d.toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "--:--";
  }
}

export const AdminEntregasCalendario: React.FC<Props> = ({
  entregas = [],
  mensajeros = [],
  clientes = [],
  cargando = false,
  onRefresh,
  onAbrirReporteMensajero,
}) => {
  // Fecha actual de referencia
  const hoyStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dia}`;
  }, []);

  // Mes y año mostrados en el calendario (referencia al 1er día del mes)
  const [mesActual, setMesActual] = useState<Date>(() => {
    const hoy = new Date();
    return new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  });

  // Día seleccionado para auditoría detallada
  const [diaSeleccionado, setDiaSeleccionado] = useState<string>(() => {
    // Si hay entregas hoy, selecciona hoy; de lo contrario el día más reciente con entregas
    if (entregas.some((e) => extraerYMD(e.fechaIso) === hoyStr)) {
      return hoyStr;
    }
    if (entregas.length > 0) {
      const fechas = entregas.map((e) => extraerYMD(e.fechaIso)).filter(Boolean);
      fechas.sort((a, b) => b.localeCompare(a));
      return fechas[0] || hoyStr;
    }
    return hoyStr;
  });

  // Modo de visualización: Cuadrícula de Calendario mensual o Lista de Auditoría
  const [modoVista, setModoVista] = useState<"calendario" | "lista">("calendario");

  // Filtros de auditoría
  const [filtroMensajero, setFiltroMensajero] = useState<string>("todos");
  const [filtroCliente, setFiltroCliente] = useState<string>("todos");
  const [filtroMetodoPago, setFiltroMetodoPago] = useState<string>("todos");
  const [busquedaTexto, setBusquedaTexto] = useState<string>("");

  // Estado de copiado temporal
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  // Modal para ver foto de entrega o voucher de datáfono
  const [modalFoto, setModalFoto] = useState<{
    titulo: string;
    foto: string;
    subtitulo: string;
  } | null>(null);

  // Mapa de nombres de mensajeros para búsqueda rápida
  const mensajerosMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const item of mensajeros) {
      m.set(item.usuario, item.nombre || `@${item.usuario}`);
    }
    return m;
  }, [mensajeros]);

  // Lista de entregas filtradas según los criterios
  const entregasFiltradas = useMemo(() => {
    return entregas.filter((e) => {
      if (filtroMensajero !== "todos" && e.usuario !== filtroMensajero) {
        return false;
      }
      if (filtroCliente !== "todos" && e.cliente !== filtroCliente) {
        return false;
      }
      if (
        filtroMetodoPago !== "todos" &&
        e.metodoPago?.toLowerCase() !== filtroMetodoPago.toLowerCase()
      ) {
        return false;
      }
      if (busquedaTexto.trim()) {
        const query = busquedaTexto.toLowerCase();
        const nomM = (mensajerosMap.get(e.usuario) || "").toLowerCase();
        const dest = (e.destino || "").toLowerCase();
        const cli = (e.cliente || "").toLowerCase();
        const met = (e.metodoPago || "").toLowerCase();
        if (
          !dest.includes(query) &&
          !cli.includes(query) &&
          !nomM.includes(query) &&
          !met.includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [entregas, filtroMensajero, filtroCliente, filtroMetodoPago, busquedaTexto, mensajerosMap]);

  // Agrupar entregas filtradas por fecha YYYY-MM-DD
  const entregasPorDiaMap = useMemo(() => {
    const map = new Map<string, RawEntregaItem[]>();
    for (const e of entregasFiltradas) {
      const ymd = extraerYMD(e.fechaIso);
      if (!ymd) continue;
      if (!map.has(ymd)) {
        map.set(ymd, []);
      }
      map.get(ymd)!.push(e);
    }
    return map;
  }, [entregasFiltradas]);

  // Días que componen la cuadrícula del mes actual (con lunes como primer día)
  const celdasCalendario = useMemo(() => {
    const anio = mesActual.getFullYear();
    const mes = mesActual.getMonth();

    // Primer día del mes
    const primerDia = new Date(anio, mes, 1);
    // getDay(): 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb
    // Queremos que Lun sea 0, Dom sea 6
    let primerDiaSemana = primerDia.getDay() - 1;
    if (primerDiaSemana === -1) primerDiaSemana = 6;

    // Total de días del mes actual
    const ultimoDia = new Date(anio, mes + 1, 0);
    const diasEnMes = ultimoDia.getDate();

    // Días del mes anterior para relleno
    const ultimoDiaMesAnterior = new Date(anio, mes, 0).getDate();

    const celdas: {
      ymd: string;
      diaNumero: number;
      enMesActual: boolean;
      esHoy: boolean;
      esSeleccionado: boolean;
      totalEntregas: number;
      entregas: RawEntregaItem[];
    }[] = [];

    // Relleno mes anterior
    for (let i = primerDiaSemana - 1; i >= 0; i--) {
      const dNum = ultimoDiaMesAnterior - i;
      const mesAnt = mes === 0 ? 11 : mes - 1;
      const anioAnt = mes === 0 ? anio - 1 : anio;
      const ymd = `${anioAnt}-${String(mesAnt + 1).padStart(2, "0")}-${String(dNum).padStart(2, "0")}`;
      const ents = entregasPorDiaMap.get(ymd) || [];
      celdas.push({
        ymd,
        diaNumero: dNum,
        enMesActual: false,
        esHoy: ymd === hoyStr,
        esSeleccionado: ymd === diaSeleccionado,
        totalEntregas: ents.length,
        entregas: ents,
      });
    }

    // Días del mes actual
    for (let d = 1; d <= diasEnMes; d++) {
      const ymd = `${anio}-${String(mes + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const ents = entregasPorDiaMap.get(ymd) || [];
      celdas.push({
        ymd,
        diaNumero: d,
        enMesActual: true,
        esHoy: ymd === hoyStr,
        esSeleccionado: ymd === diaSeleccionado,
        totalEntregas: ents.length,
        entregas: ents,
      });
    }

    // Relleno mes siguiente hasta completar múltiplos de 7 (mínimo 35 o 42 celdas)
    const resto = celdas.length % 7;
    if (resto > 0) {
      const diasRestantes = 7 - resto;
      const mesSig = mes === 11 ? 0 : mes + 1;
      const anioSig = mes === 11 ? anio + 1 : anio;
      for (let d = 1; d <= diasRestantes; d++) {
        const ymd = `${anioSig}-${String(mesSig + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const ents = entregasPorDiaMap.get(ymd) || [];
        celdas.push({
          ymd,
          diaNumero: d,
          enMesActual: false,
          esHoy: ymd === hoyStr,
          esSeleccionado: ymd === diaSeleccionado,
          totalEntregas: ents.length,
          entregas: ents,
        });
      }
    }

    return celdas;
  }, [mesActual, entregasPorDiaMap, diaSeleccionado, hoyStr]);

  // Entregas del día actualmente seleccionado para auditoría
  const entregasDiaSeleccionado = useMemo(() => {
    return entregasPorDiaMap.get(diaSeleccionado) || [];
  }, [entregasPorDiaMap, diaSeleccionado]);

  // Estadísticas del día seleccionado
  const metricasDia = useMemo(() => {
    const total = entregasDiaSeleccionado.length;
    const duracionTotal = entregasDiaSeleccionado.reduce((s, e) => s + (e.duracionMin || 0), 0);
    const promMin = total > 0 ? Math.round(duracionTotal / total) : 0;
    const clientesSet = new Set(entregasDiaSeleccionado.map((e) => e.cliente));
    const mensajerosSet = new Set(entregasDiaSeleccionado.map((e) => e.usuario));

    // Conteo por método de pago
    const metodos: Record<string, number> = {};
    for (const e of entregasDiaSeleccionado) {
      const m = e.metodoPago || "efectivo";
      metodos[m] = (metodos[m] || 0) + 1;
    }

    return {
      total,
      duracionTotal,
      promMin,
      totalClientes: clientesSet.size,
      totalMensajeros: mensajerosSet.size,
      metodos,
    };
  }, [entregasDiaSeleccionado]);

  // Estadísticas del mes actual seleccionado
  const metricasMes = useMemo(() => {
    const anio = mesActual.getFullYear();
    const mes = mesActual.getMonth() + 1;
    const prefijoMes = `${anio}-${String(mes).padStart(2, "0")}`;

    let totalEntregasMes = 0;
    let diaMaxYmd = "";
    let maxEntregasDia = 0;
    const diasConActividad = new Set<string>();

    for (const [ymd, arr] of entregasPorDiaMap.entries()) {
      if (ymd.startsWith(prefijoMes)) {
        totalEntregasMes += arr.length;
        if (arr.length > 0) diasConActividad.add(ymd);
        if (arr.length > maxEntregasDia) {
          maxEntregasDia = arr.length;
          diaMaxYmd = ymd;
        }
      }
    }

    const promedioPorDiaActivo =
      diasConActividad.size > 0 ? (totalEntregasMes / diasConActividad.size).toFixed(1) : "0";

    return {
      totalEntregasMes,
      diasActivos: diasConActividad.size,
      diaMaxYmd,
      maxEntregasDia,
      promedioPorDiaActivo,
    };
  }, [mesActual, entregasPorDiaMap]);

  // Navegación de meses
  const irMesAnterior = () => {
    setMesActual(new Date(mesActual.getFullYear(), mesActual.getMonth() - 1, 1));
  };

  const irMesSiguiente = () => {
    setMesActual(new Date(mesActual.getFullYear(), mesActual.getMonth() + 1, 1));
  };

  const irHoy = () => {
    const hoy = new Date();
    setMesActual(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
    setDiaSeleccionado(hoyStr);
  };

  // Selector directo de mes y año
  const cambiarMes = (nuevoMesIdx: number) => {
    setMesActual(new Date(mesActual.getFullYear(), nuevoMesIdx, 1));
  };

  const cambiarAnio = (nuevoAnio: number) => {
    setMesActual(new Date(nuevoAnio, mesActual.getMonth(), 1));
  };

  // Copiar resumen de entrega al portapapeles
  const copiarRegistro = (e: RawEntregaItem, id: string) => {
    const texto = `[AUDITORÍA AGILK - ENTREGA]
Fecha: ${formatearFechaLegible(extraerYMD(e.fechaIso))} (${formatearHora(e.fechaIso)})
Mensajero: ${mensajerosMap.get(e.usuario) || e.usuario} (@${e.usuario})
Cliente: ${e.cliente}
Destino: ${e.destino}
Duración: ${e.duracionMin || 0} min
Método de Pago: ${e.metodoPago || "Efectivo"}`;

    navigator.clipboard.writeText(texto).then(() => {
      setCopiadoId(id);
      setTimeout(() => setCopiadoId(null), 2000);
    });
  };

  // Exportar auditoría del día en formato CSV
  const exportarAuditoriaDiaCSV = () => {
    if (entregasDiaSeleccionado.length === 0) return;

    const cabeceras = ["Fecha", "Hora", "Mensajero", "Usuario", "Cliente", "Destino", "DuracionMin", "MetodoPago"];
    const filas = entregasDiaSeleccionado.map((e) => [
      extraerYMD(e.fechaIso),
      formatearHora(e.fechaIso),
      `"${(mensajerosMap.get(e.usuario) || e.usuario).replace(/"/g, '""')}"`,
      `"${e.usuario}"`,
      `"${(e.cliente || "").replace(/"/g, '""')}"`,
      `"${(e.destino || "").replace(/"/g, '""')}"`,
      e.duracionMin || 0,
      `"${(e.metodoPago || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [cabeceras.join(","), ...filas.map((f) => f.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `auditoria-entregas-${diaSeleccionado}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="admin-calendario-entregas-root" className="w-full flex flex-col gap-5">
      {/* ======================================================== */}
      {/* ENCABEZADO DE AUDITORÍA Y CALENDARIO                     */}
      {/* ======================================================== */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#0A2861] via-[#123E8F] to-[#1E3A8A] text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-white/10 text-amber-300 backdrop-blur-xs">
            <CalendarDays size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white font-['Space_Grotesk'] m-0">
                Calendario de Entregas & Auditoría Diaria
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                Historial
              </span>
            </div>
            <p className="text-xs text-blue-100 m-0 mt-0.5">
              Supervisión cronológica de entregas realizadas por día, clientes atendidos y auditoría de despacho
            </p>
          </div>
        </div>

        {/* Acciones y selector de modo de vista */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-white/10 p-1 rounded-xl border border-white/20">
            <button
              type="button"
              id="btn-vista-calendario-mes"
              onClick={() => setModoVista("calendario")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                modoVista === "calendario"
                  ? "bg-white text-[#123E8F] shadow-xs"
                  : "text-blue-100 hover:text-white"
              }`}
            >
              <CalendarIcon size={13} />
              <span>Cuadrícula Mes</span>
            </button>
            <button
              type="button"
              id="btn-vista-calendario-lista"
              onClick={() => setModoVista("lista")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                modoVista === "lista"
                  ? "bg-white text-[#123E8F] shadow-xs"
                  : "text-blue-100 hover:text-white"
              }`}
            >
              <ListFilter size={13} />
              <span>Lista Cronológica</span>
            </button>
          </div>

          {onRefresh && (
            <button
              type="button"
              id="btn-refresh-calendario"
              onClick={onRefresh}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCw size={15} className={cargando ? "animate-spin" : ""} />
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* BARRA DE FILTROS INTERACTIVOS                            */}
      {/* ======================================================== */}
      <div className="bg-white p-4 rounded-2xl border border-[#E1E6EF] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Buscador general */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            id="input-buscar-auditoria"
            placeholder="Buscar por dirección, cliente, mensajero o método..."
            value={busquedaTexto}
            onChange={(e) => setBusquedaTexto(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition-all text-slate-800"
          />
          {busquedaTexto && (
            <button
              type="button"
              onClick={() => setBusquedaTexto("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold px-1"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filtros desplegables */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Mensajero */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200 text-xs">
            <Users size={13} className="text-[#123E8F]" />
            <select
              id="filtro-calendario-mensajero"
              value={filtroMensajero}
              onChange={(e) => setFiltroMensajero(e.target.value)}
              className="bg-transparent border-none text-slate-700 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="todos">Todos los mensajeros</option>
              {mensajeros.map((m) => (
                <option key={m.usuario} value={m.usuario}>
                  {m.nombre} (@{m.usuario})
                </option>
              ))}
            </select>
          </div>

          {/* Cliente */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200 text-xs">
            <Building2 size={13} className="text-[#123E8F]" />
            <select
              id="filtro-calendario-cliente"
              value={filtroCliente}
              onChange={(e) => setFiltroCliente(e.target.value)}
              className="bg-transparent border-none text-slate-700 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="todos">Todos los clientes</option>
              {clientes.map((c) => (
                <option key={c.nombre} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Método de Pago */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200 text-xs">
            <CreditCard size={13} className="text-[#123E8F]" />
            <select
              id="filtro-calendario-metodo"
              value={filtroMetodoPago}
              onChange={(e) => setFiltroMetodoPago(e.target.value)}
              className="bg-transparent border-none text-slate-700 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="todos">Todos los métodos</option>
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia</option>
              <option value="datafono">Datáfono</option>
              <option value="nequi">Nequi / Daviplata</option>
            </select>
          </div>

          {/* Limpiar filtros si alguno está activo */}
          {(filtroMensajero !== "todos" ||
            filtroCliente !== "todos" ||
            filtroMetodoPago !== "todos" ||
            busquedaTexto !== "") && (
            <button
              type="button"
              id="btn-limpiar-filtros-calendario"
              onClick={() => {
                setFiltroMensajero("todos");
                setFiltroCliente("todos");
                setFiltroMetodoPago("todos");
                setBusquedaTexto("");
              }}
              className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 font-semibold transition-colors cursor-pointer"
            >
              Restablecer
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* CUERPO PRINCIPAL: CALENDARIO Y AUDITORÍA                 */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* COLUMNA IZQUIERDA (7 cols): NAVEGADOR MENSUAL Y CUADRÍCULA */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E1E6EF] shadow-xs flex flex-col gap-4">
            {/* Controles de Navegación del Mes */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="btn-mes-anterior"
                  onClick={irMesAnterior}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                  title="Mes anterior"
                >
                  <ChevronLeft size={16} />
                </button>

                {/* Dropdowns rápidos de Mes y Año */}
                <div className="flex items-center gap-1.5">
                  <select
                    id="select-mes-calendario"
                    value={mesActual.getMonth()}
                    onChange={(e) => cambiarMes(parseInt(e.target.value, 10))}
                    className="font-['Space_Grotesk'] font-bold text-base text-[#0A2861] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    {MESES.map((nom, idx) => (
                      <option key={nom} value={idx}>
                        {nom}
                      </option>
                    ))}
                  </select>

                  <select
                    id="select-anio-calendario"
                    value={mesActual.getFullYear()}
                    onChange={(e) => cambiarAnio(parseInt(e.target.value, 10))}
                    className="font-['Space_Grotesk'] font-bold text-base text-[#0A2861] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    {[2024, 2025, 2026, 2027, 2028].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  id="btn-mes-siguiente"
                  onClick={irMesSiguiente}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                  title="Mes siguiente"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Botón rápido para volver a Hoy */}
              <button
                type="button"
                id="btn-calendario-ir-hoy"
                onClick={irHoy}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-[#123E8F] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <CalendarIcon size={13} />
                <span>Ir a Hoy</span>
              </button>
            </div>

            {/* VISTA 1: CUADRÍCULA MENSUAL */}
            {modoVista === "calendario" && (
              <div id="grid-calendario-container" className="w-full">
                {/* Cabecera de días de la semana */}
                <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-center">
                  {DIAS_SEMANA.map((d, i) => (
                    <div
                      key={d}
                      className={`text-xs font-bold py-1 ${
                        i >= 5 ? "text-slate-400" : "text-slate-600"
                      }`}
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Celdas de los días */}
                <div className="grid grid-cols-7 gap-1.5">
                  {celdasCalendario.map((celda) => {
                    const tieneEntregas = celda.totalEntregas > 0;
                    const esSeleccionado = celda.esSeleccionado;
                    const esHoy = celda.esHoy;

                    return (
                      <button
                        key={celda.ymd}
                        type="button"
                        id={`celda-calendario-${celda.ymd}`}
                        onClick={() => setDiaSeleccionado(celda.ymd)}
                        className={`min-h-[72px] sm:min-h-[82px] p-1.5 sm:p-2 rounded-xl text-left flex flex-col justify-between transition-all cursor-pointer relative border ${
                          esSeleccionado
                            ? "bg-blue-50/90 border-[#123E8F] ring-2 ring-[#123E8F]/30 shadow-xs"
                            : celda.enMesActual
                            ? tieneEntregas
                              ? "bg-white border-blue-200 hover:border-blue-400 hover:shadow-xs"
                              : "bg-white border-slate-200/80 hover:bg-slate-50"
                            : "bg-slate-50/60 border-slate-100 text-slate-300"
                        }`}
                      >
                        {/* Fila superior: número de día y marcador de hoy */}
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-xs font-bold rounded-md px-1.5 py-0.5 ${
                              esHoy
                                ? "bg-[#123E8F] text-white"
                                : esSeleccionado
                                ? "text-[#123E8F] font-extrabold"
                                : celda.enMesActual
                                ? "text-slate-800"
                                : "text-slate-400"
                            }`}
                          >
                            {celda.diaNumero}
                          </span>

                          {esHoy && (
                            <span className="text-[9px] font-bold text-blue-600 uppercase tracking-tight">
                              Hoy
                            </span>
                          )}
                        </div>

                        {/* Indicadores de entregas */}
                        <div className="w-full mt-1">
                          {tieneEntregas ? (
                            <div className="flex flex-col gap-1">
                              <span
                                className={`text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded-md inline-flex items-center justify-between w-full ${
                                  esSeleccionado
                                    ? "bg-[#123E8F] text-white"
                                    : celda.totalEntregas >= 6
                                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                                    : "bg-blue-100 text-[#0A2861] border border-blue-200"
                                }`}
                              >
                                <span>{celda.totalEntregas}</span>
                                <span className="text-[9px] font-medium hidden sm:inline">
                                  {celda.totalEntregas === 1 ? "entrega" : "entregas"}
                                </span>
                              </span>

                              {/* Puntos de clientes / mensajeros rápidos */}
                              <div className="flex items-center gap-1 overflow-hidden px-0.5">
                                {Array.from(new Set(celda.entregas.map((e) => e.cliente)))
                                  .slice(0, 3)
                                  .map((c, idx) => (
                                    <span
                                      key={idx}
                                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                                      title={`Cliente: ${c}`}
                                    />
                                  ))}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-300 italic hidden sm:block">
                              —
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* VISTA 2: LISTA CRONOLÓGICA DE AUDITORÍA */}
            {modoVista === "lista" && (
              <div id="lista-auditoria-container" className="flex flex-col gap-2 max-h-[500px] overflow-y-auto pr-1">
                {entregasFiltradas.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    No se encontraron entregas con los filtros seleccionados.
                  </div>
                ) : (
                  entregasFiltradas
                    .slice()
                    .sort((a, b) => (b.fechaIso || "").localeCompare(a.fechaIso || ""))
                    .map((e, idx) => {
                      const ymd = extraerYMD(e.fechaIso);
                      const esSeleccionado = ymd === diaSeleccionado;
                      return (
                        <div
                          key={e.id || idx}
                          onClick={() => setDiaSeleccionado(ymd)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            esSeleccionado
                              ? "bg-blue-50/80 border-[#123E8F] ring-1 ring-[#123E8F]"
                              : "bg-white border-slate-200 hover:border-blue-300"
                          }`}
                        >
                          <div className="flex items-start sm:items-center gap-3">
                            <div className="p-2 rounded-lg bg-blue-50 text-[#123E8F] shrink-0">
                              <CalendarIcon size={16} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs text-slate-900">
                                  {formatearFechaLegible(ymd)}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {formatearHora(e.fechaIso)}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {e.cliente}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                                <MapPin size={12} className="text-slate-400 shrink-0" />
                                <span className="truncate max-w-[280px] sm:max-w-[360px]">
                                  {e.destino || "Sin dirección especificada"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              @{e.usuario}
                            </span>
                            <span className="text-xs font-bold text-slate-800">
                              {e.duracionMin || 0} min
                            </span>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            {/* Barra de métricas resumen del mes consultado */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 flex-wrap">
                <span>
                  Mes auditado:{" "}
                  <strong className="text-slate-900">
                    {MESES[mesActual.getMonth()]} {mesActual.getFullYear()}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Total entregas:{" "}
                  <strong className="text-[#123E8F] font-bold">
                    {metricasMes.totalEntregasMes}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Días con actividad:{" "}
                  <strong className="text-slate-800">{metricasMes.diasActivos} días</strong>
                </span>
              </div>

              {metricasMes.maxEntregasDia > 0 && (
                <div className="text-slate-600">
                  Pico del mes:{" "}
                  <strong className="text-amber-700">
                    {metricasMes.maxEntregasDia} entregas ({extraerYMD(metricasMes.diaMaxYmd)})
                  </strong>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA (5 cols): AUDITORÍA DEL DÍA SELECCIONADO */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E1E6EF] shadow-xs flex flex-col gap-4">
            {/* Encabezado del día en inspección */}
            <div className="pb-3 border-b border-slate-100 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#123E8F] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  Auditoría Diaria
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    id="btn-exportar-csv-dia"
                    onClick={exportarAuditoriaDiaCSV}
                    disabled={entregasDiaSeleccionado.length === 0}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 text-xs font-semibold"
                    title="Exportar registros del día a CSV"
                  >
                    <Download size={13} />
                    <span className="hidden sm:inline">CSV</span>
                  </button>
                  <button
                    type="button"
                    id="btn-imprimir-dia"
                    onClick={() => window.print()}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                    title="Imprimir vista de auditoría"
                  >
                    <Printer size={13} />
                    <span className="hidden sm:inline">Imprimir</span>
                  </button>
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-[#0A2861] font-['Space_Grotesk'] m-0">
                {formatearFechaLegible(diaSeleccionado)}
              </h3>
              <p className="text-xs text-slate-500 m-0">
                {diaSeleccionado === hoyStr ? "Entregas del día de hoy en curso" : "Registro histórico de despachos del día"}
              </p>
            </div>

            {/* Matriz de métricas del día seleccionado */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">Entregas</span>
                <span className="text-lg font-bold font-['Space_Grotesk'] text-[#0A2861] block">
                  {metricasDia.total}
                </span>
                <span className="text-[10px] text-slate-400">Despachos</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">Mensajeros</span>
                <span className="text-lg font-bold font-['Space_Grotesk'] text-[#123E8F] block">
                  {metricasDia.totalMensajeros}
                </span>
                <span className="text-[10px] text-slate-400">Activos en el día</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">Clientes</span>
                <span className="text-lg font-bold font-['Space_Grotesk'] text-emerald-700 block">
                  {metricasDia.totalClientes}
                </span>
                <span className="text-[10px] text-slate-400">Atendidos</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">Promedio</span>
                <span className="text-lg font-bold font-['Space_Grotesk'] text-amber-700 block">
                  {metricasDia.promMin} min
                </span>
                <span className="text-[10px] text-slate-400">Por despacho</span>
              </div>
            </div>

            {/* Desglose de métodos de pago del día */}
            {metricasDia.total > 0 && Object.keys(metricasDia.metodos).length > 0 && (
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <CreditCard size={13} className="text-slate-500" />
                  Métodos de cobro:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {Object.entries(metricasDia.metodos).map(([metodo, cant]) => (
                    <span
                      key={metodo}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium text-[11px]"
                    >
                      <strong className="capitalize">{metodo}</strong>: {cant}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Lista detallada de entregas del día */}
            <div className="flex flex-col gap-2.5 mt-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
                <span>Registros del día ({entregasDiaSeleccionado.length})</span>
                <span>Orden: Hora de despacho</span>
              </div>

              {entregasDiaSeleccionado.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-2">
                  <AlertCircle size={24} className="text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700">
                    No hay entregas registradas en esta fecha ({diaSeleccionado}).
                  </span>
                  <span className="text-[11px] text-slate-500 max-w-xs">
                    Selecciona en el calendario un día con indicador numérico para auditar sus despachos.
                  </span>
                </div>
              ) : (
                <div
                  id="lista-entregas-dia-scroll"
                  className="flex flex-col gap-3 max-h-[550px] overflow-y-auto pr-1"
                >
                  {entregasDiaSeleccionado.map((entrega, idx) => {
                    const itemKey = entrega.id || `ent-${idx}-${entrega.usuario}`;
                    const nombreM = mensajerosMap.get(entrega.usuario) || `@${entrega.usuario}`;
                    const copiado = copiadoId === itemKey;

                    return (
                      <div
                        key={itemKey}
                        id={`auditoria-item-${idx}`}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all shadow-2xs flex flex-col gap-2.5"
                      >
                        {/* Cabecera del registro */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#0A2861] bg-blue-50 px-2 py-0.5 rounded border border-blue-100 flex items-center gap-1">
                              <Clock size={11} className="text-[#123E8F]" />
                              {formatearHora(entrega.fechaIso)}
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {entrega.cliente}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                              {entrega.duracionMin || 0} min
                            </span>
                            <button
                              type="button"
                              onClick={() => copiarRegistro(entrega, itemKey)}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Copiar datos del registro"
                            >
                              {copiado ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                            </button>
                          </div>
                        </div>

                        {/* Destino y dirección */}
                        <div className="flex items-start gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <MapPin size={14} className="text-rose-500 shrink-0 mt-0.5" />
                          <div className="text-xs text-slate-800 font-medium leading-relaxed flex-1">
                            {entrega.destino || "Sin dirección registrada"}
                          </div>
                        </div>

                        {/* Evidencias fotográficas (Voucher datáfono o foto entrega) */}
                        {(entrega.fotoDatafono || entrega.foto) && (
                          <div className="flex items-center gap-2 flex-wrap pt-1">
                            {entrega.fotoDatafono && (
                              <button
                                type="button"
                                onClick={() =>
                                  setModalFoto({
                                    titulo: "Evidencia de Pago Datáfono (Voucher)",
                                    subtitulo: `Despacho para ${entrega.cliente} · Mensajero: @${entrega.usuario} · ${formatearHora(entrega.fechaIso)}`,
                                    foto: entrega.fotoDatafono!,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-[11px] font-semibold transition-colors cursor-pointer"
                                title="Ver comprobante o voucher de datáfono"
                              >
                                <CreditCard size={12} className="text-blue-600" />
                                <span>Ver Voucher Datáfono</span>
                              </button>
                            )}

                            {entrega.foto && (
                              <button
                                type="button"
                                onClick={() =>
                                  setModalFoto({
                                    titulo: "Fotografía de Entrega",
                                    subtitulo: `Despacho para ${entrega.cliente} · Mensajero: @${entrega.usuario} · ${formatearHora(entrega.fechaIso)}`,
                                    foto: entrega.foto!,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 text-[11px] font-semibold transition-colors cursor-pointer"
                                title="Ver foto de la entrega"
                              >
                                <ImageIcon size={12} className="text-slate-600" />
                                <span>Foto Entrega</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* Pie: Mensajero y método de cobro */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-[#123E8F] text-white flex items-center justify-center text-[10px] font-bold">
                              {nombreM.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-semibold text-slate-800">{nombreM}</span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              @{entrega.usuario}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize ${
                              entrega.metodoPago === "datafono"
                                ? "bg-blue-100 text-blue-800 border border-blue-200 font-bold"
                                : "bg-slate-100 text-slate-600"
                            }`}>
                              {entrega.metodoPago || "Efectivo"}
                            </span>

                            {onAbrirReporteMensajero && (
                              <button
                                type="button"
                                onClick={() => onAbrirReporteMensajero(entrega.usuario)}
                                className="text-[11px] text-blue-700 hover:text-blue-900 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                                title="Abrir reporte PDF de este mensajero"
                              >
                                <FileText size={11} />
                                <span>PDF</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de visualización de comprobante o fotografía */}
      {modalFoto && (
        <div
          id="modal-visualizador-foto"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 40, 97, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
          onClick={() => setModalFoto(null)}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              maxWidth: "520px",
              width: "100%",
              overflow: "hidden",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: `1px solid ${TOKENS.line}`,
              display: "flex",
              flexDirection: "column",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del modal */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: `1px solid ${TOKENS.line}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                background: "#FAFBFD",
              }}
            >
              <div>
                <h4
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: 16,
                    color: TOKENS.ink,
                    margin: 0,
                  }}
                >
                  {modalFoto.titulo}
                </h4>
                <p
                  style={{
                    fontSize: 12,
                    color: TOKENS.muted,
                    margin: "4px 0 0 0",
                  }}
                >
                  {modalFoto.subtitulo}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalFoto(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: TOKENS.muted,
                  padding: 4,
                }}
                title="Cerrar ventana"
              >
                <X size={20} />
              </button>
            </div>

            {/* Imagen ampliada */}
            <div
              style={{
                padding: "16px",
                background: "#0F172A",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                maxHeight: "65vh",
                overflow: "auto",
              }}
            >
              <img
                src={modalFoto.foto}
                alt={modalFoto.titulo}
                style={{
                  maxWidth: "100%",
                  maxHeight: "55vh",
                  objectFit: "contain",
                  borderRadius: 8,
                }}
              />
            </div>

            {/* Footer con botón de cerrar */}
            <div
              style={{
                padding: "12px 20px",
                borderTop: `1px solid ${TOKENS.line}`,
                display: "flex",
                justifyContent: "flex-end",
                background: "#FAFBFD",
              }}
            >
              <button
                type="button"
                onClick={() => setModalFoto(null)}
                style={{
                  background: "#123E8F",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 18px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cerrar comprobante
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

