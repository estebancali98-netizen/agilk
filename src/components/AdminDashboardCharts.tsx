import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  Package,
  Clock,
  DollarSign,
  Users,
  Building2,
  TrendingUp,
  RefreshCw,
  BarChart3,
  Award,
  Filter,
  CheckCircle2,
  SlidersHorizontal,
  ChevronDown,
  Zap,
  Timer,
  Trophy,
  Calendar,
  CheckCheck,
} from "lucide-react";
import { DashboardMetricsData, EntregaDiaChartData } from "../types";
import { TOKENS, moneda } from "./Common";

interface Props {
  metrics: DashboardMetricsData | null;
  cargando: boolean;
  onRefresh: () => void;
}

const PALETTE = [
  "#123E8F",
  "#2563EB",
  "#0D9488",
  "#D97706",
  "#7C3AED",
  "#E11D48",
  "#059669",
  "#4F46E5",
  "#EA580C",
];

const COLOR_TOTAL = "#0A2861";

export const AdminDashboardCharts: React.FC<Props> = ({
  metrics,
  cargando,
  onRefresh,
}) => {
  // -------------------------------------------------------------
  // ESTADO DE CONTROLES: Gráfica 1 (Volumen de Pedidos Diarios)
  // -------------------------------------------------------------
  const [entregasDimension, setEntregasDimension] = useState<"total" | "mensajeros" | "clientes">("total");
  const [entregasFiltroItem, setEntregasFiltroItem] = useState<string>("todos");
  const [entregasTotalizar, setEntregasTotalizar] = useState<boolean>(true);
  const [entregasTipoGrafico, setEntregasTipoGrafico] = useState<"area" | "barras">("area");
  const [entregasRango, setEntregasRango] = useState<"7" | "14" | "30">("7");
  const [entregasModo, setEntregasModo] = useState<"total" | "metodosPago">("total");

  // -------------------------------------------------------------
  // ESTADO DE CONTROLES: Gráfica 2 (Horas Trabajadas)
  // -------------------------------------------------------------
  const [horasDimension, setHorasDimension] = useState<"mensajeros" | "clientes">("mensajeros");
  const [horasFiltroItem, setHorasFiltroItem] = useState<string>("todos");
  const [horasTotalizar, setHorasTotalizar] = useState<boolean>(true);

  // -------------------------------------------------------------
  // ESTADO DE CONTROLES: Gráfica 3 (Facturación & Montos)
  // -------------------------------------------------------------
  const [montoDimension, setMontoDimension] = useState<"clientes" | "mensajeros">("clientes");
  const [montoFiltroItem, setMontoFiltroItem] = useState<string>("todos");
  const [montoVista, setMontoVista] = useState<"barras" | "pie">("barras");
  const [montoTotalizar, setMontoTotalizar] = useState<boolean>(true);

  // -------------------------------------------------------------
  // ESTADO DE CONTROLES: Gráfica 4 (Desempeño Promedio de Mensajeros)
  // -------------------------------------------------------------
  const [desempenoMetrica, setDesempenoMetrica] = useState<"productividad" | "velocidad" | "volumen_horas">("productividad");
  const [desempenoFiltroMensajero, setDesempenoFiltroMensajero] = useState<string>("todos");
  const [desempenoMostrarPromedio, setDesempenoMostrarPromedio] = useState<boolean>(true);
  const [velocidadDimension, setVelocidadDimension] = useState<"mensajeros" | "clientes">("mensajeros");
  const [velocidadTotalizar, setVelocidadTotalizar] = useState<boolean>(true);

  // Listas de mensajeros y clientes para los selects
  const listaMensajeros = useMemo(() => {
    if (!metrics) return [];
    if (metrics.listaMensajeros && metrics.listaMensajeros.length > 0) {
      return metrics.listaMensajeros;
    }
    return metrics.horasPorMensajero.map((m) => ({
      usuario: m.usuario,
      nombre: m.nombre,
    }));
  }, [metrics]);

  const listaClientes = useMemo(() => {
    if (!metrics) return [];
    if (metrics.listaClientes && metrics.listaClientes.length > 0) {
      return metrics.listaClientes;
    }
    return metrics.horasPorCliente.map((c) => ({
      nombre: c.cliente,
      tarifa: c.tarifa,
    }));
  }, [metrics]);

  // -------------------------------------------------------------
  // CÁLCULO DINÁMICO: GRÁFICA 1 (Volumen de Pedidos Diarios)
  // -------------------------------------------------------------
  const datosEntregasPorDia = useMemo(() => {
    if (!metrics) return [];

    // Si es "total" o no hay raw data, usar metrics.entregasPorDia
    if (
      (entregasDimension === "total" && entregasFiltroItem === "todos") ||
      !metrics.todasEntregas ||
      metrics.todasEntregas.length === 0
    ) {
      return metrics.entregasPorDia;
    }

    // Filtrar entregas según la dimensión y selección elegida
    const filtradas = metrics.todasEntregas.filter((e) => {
      if (entregasDimension === "mensajeros") {
        if (entregasFiltroItem === "todos") return true;
        return e.usuario === entregasFiltroItem;
      }
      if (entregasDimension === "clientes") {
        if (entregasFiltroItem === "todos") return true;
        return e.cliente === entregasFiltroItem;
      }
      return true;
    });

    // Mapear sobre los días disponibles en metrics.entregasPorDia
    return metrics.entregasPorDia.map((baseDia) => {
      const delDia = filtradas.filter(
        (e) => e.fechaIso && e.fechaIso.slice(0, 10) === baseDia.fecha
      );
      const totalMin = delDia.reduce((acc, cur) => acc + (cur.duracionMin || 0), 0);
      let ef = 0;
      let dat = 0;
      let tr = 0;
      delDia.forEach((e) => {
        const met = (e.metodoPago || "").toLowerCase();
        if (met.includes("efectivo")) ef++;
        else if (met.includes("datafono")) dat++;
        else if (met.includes("transferencia")) tr++;
        else ef++;
      });

      return {
        ...baseDia,
        entregas: delDia.length,
        duracionPromedio: delDia.length > 0 ? Math.round(totalMin / delDia.length) : 0,
        pedidosTotales: delDia.length,
        efectivoCount: ef,
        datafonoCount: dat,
        transferenciaCount: tr,
        totalPlataforma: baseDia.entregas,
      };
    });
  }, [metrics, entregasDimension, entregasFiltroItem]);

  // Datos filtrados por rango de días (7, 14, 30 días)
  const datosEntregasRango = useMemo(() => {
    const num = Number(entregasRango) || 7;
    return datosEntregasPorDia.slice(-num);
  }, [datosEntregasPorDia, entregasRango]);

  const totalEntregasFiltradas = useMemo(() => {
    return datosEntregasRango.reduce((acc, cur) => acc + cur.entregas, 0);
  }, [datosEntregasRango]);

  const promedioDiarioRango = useMemo(() => {
    if (datosEntregasRango.length === 0) return 0;
    return Number((totalEntregasFiltradas / datosEntregasRango.length).toFixed(1));
  }, [totalEntregasFiltradas, datosEntregasRango]);

  const diaPico = useMemo(() => {
    if (datosEntregasRango.length === 0) return null;
    return datosEntregasRango.reduce(
      (max, cur) => (cur.entregas > (max?.entregas || 0) ? cur : max),
      datosEntregasRango[0]
    );
  }, [datosEntregasRango]);

  const totalesMetodosPago = useMemo(() => {
    let ef = 0;
    let dat = 0;
    let tr = 0;
    datosEntregasRango.forEach((d) => {
      ef += d.efectivoCount || 0;
      dat += d.datafonoCount || 0;
      tr += d.transferenciaCount || 0;
    });
    return { ef, dat, tr };
  }, [datosEntregasRango]);

  // -------------------------------------------------------------
  // CÁLCULO DINÁMICO: GRÁFICA 2 (Horas Trabajadas)
  // -------------------------------------------------------------
  const datosHoras = useMemo(() => {
    if (!metrics) return [];

    if (horasDimension === "mensajeros") {
      let base = [...metrics.horasPorMensajero];
      if (horasFiltroItem !== "todos") {
        base = base.filter((m) => m.usuario === horasFiltroItem);
      }

      const totalHorasItem = metrics.totalHoras;
      const result = base.map((m) => ({
        label: m.nombre,
        sub: `@${m.usuario}`,
        horas: m.horas,
        entregas: m.entregas,
        monto: m.monto,
        isTotal: false,
      }));

      if (horasTotalizar && (base.length > 1 || horasFiltroItem !== "todos")) {
        result.unshift({
          label: "∑ TOTAL CONSOLIDADO",
          sub: "Plataforma General",
          horas: totalHorasItem,
          entregas: metrics.totalEntregas,
          monto: metrics.totalMonto,
          isTotal: true,
        });
      }
      return result;
    } else {
      // Clientes
      let base = [...metrics.horasPorCliente];
      if (horasFiltroItem !== "todos") {
        base = base.filter((c) => c.cliente === horasFiltroItem);
      }

      const totalHorasItem = metrics.totalHoras;
      const result = base.map((c) => ({
        label: c.cliente,
        sub: `${moneda(c.tarifa)}/h`,
        horas: c.horas,
        entregas: 0,
        monto: c.monto,
        isTotal: false,
      }));

      if (horasTotalizar && (base.length > 1 || horasFiltroItem !== "todos")) {
        result.unshift({
          label: "∑ TOTAL CONSOLIDADO",
          sub: "Plataforma General",
          horas: totalHorasItem,
          entregas: metrics.totalEntregas,
          monto: metrics.totalMonto,
          isTotal: true,
        });
      }
      return result;
    }
  }, [metrics, horasDimension, horasFiltroItem, horasTotalizar]);

  // -------------------------------------------------------------
  // CÁLCULO DINÁMICO: GRÁFICA 3 (Montos / Facturación)
  // -------------------------------------------------------------
  const datosMonto = useMemo(() => {
    if (!metrics) return [];

    if (montoDimension === "clientes") {
      let base = [...metrics.horasPorCliente];
      if (montoFiltroItem !== "todos") {
        base = base.filter((c) => c.cliente === montoFiltroItem);
      }
      const items = base.map((c, idx) => ({
        label: c.cliente,
        valor: c.monto,
        horas: c.horas,
        tarifa: c.tarifa,
        color: PALETTE[idx % PALETTE.length],
        isTotal: false,
      }));

      if (montoTotalizar && montoVista === "barras" && (base.length > 1 || montoFiltroItem !== "todos")) {
        items.unshift({
          label: "∑ TOTAL GENERAL",
          valor: metrics.totalMonto,
          horas: metrics.totalHoras,
          tarifa: 0,
          color: COLOR_TOTAL,
          isTotal: true,
        });
      }
      return items;
    } else {
      // Mensajeros
      let base = [...metrics.horasPorMensajero];
      if (montoFiltroItem !== "todos") {
        base = base.filter((m) => m.usuario === montoFiltroItem);
      }
      const items = base.map((m, idx) => ({
        label: m.nombre,
        valor: m.monto,
        horas: m.horas,
        tarifa: 0,
        color: PALETTE[idx % PALETTE.length],
        isTotal: false,
      }));

      if (montoTotalizar && montoVista === "barras" && (base.length > 1 || montoFiltroItem !== "todos")) {
        items.unshift({
          label: "∑ TOTAL GENERAL",
          valor: metrics.totalMonto,
          horas: metrics.totalHoras,
          tarifa: 0,
          color: COLOR_TOTAL,
          isTotal: true,
        });
      }
      return items;
    }
  }, [metrics, montoDimension, montoFiltroItem, montoVista, montoTotalizar]);

  const sumaMontoFiltrado = useMemo(() => {
    return datosMonto.filter((d) => !d.isTotal).reduce((acc, cur) => acc + cur.valor, 0);
  }, [datosMonto]);

  // -------------------------------------------------------------
  // CÁLCULO DINÁMICO: GRÁFICA 4 (Desempeño Promedio de Mensajeros)
  // -------------------------------------------------------------
  const datosDesempenoMensajeros = useMemo(() => {
    if (!metrics) return [];
    let base = metrics.horasPorMensajero || [];
    if (desempenoFiltroMensajero !== "todos") {
      base = base.filter((m) => m.usuario === desempenoFiltroMensajero);
    }
    return base.map((m, idx) => {
      const ent = metrics.todasEntregas ? metrics.todasEntregas.filter((e) => e.usuario === m.usuario) : [];
      const totalMin = ent.reduce((s, e) => s + (e.duracionMin || 0), 0);
      const promedioMin = ent.length > 0 ? Math.round(totalMin / ent.length) : (m.promedioMinPorEntrega || 0);
      const entregasPorHora = m.horas > 0 ? Number((m.entregas / m.horas).toFixed(1)) : (m.entregasPorHora || 0);

      return {
        usuario: m.usuario,
        label: m.nombre,
        nombre: m.nombre,
        sub: `@${m.usuario}`,
        horas: m.horas,
        entregas: m.entregas,
        monto: m.monto,
        promedioMin,
        entregasPorHora,
        score: m.rendimientoScore || Math.min(100, Math.round(entregasPorHora * 35)),
        color: PALETTE[idx % PALETTE.length],
      };
    });
  }, [metrics, desempenoFiltroMensajero]);

  const promedioEquipoEntregas = useMemo(() => {
    if (!metrics || metrics.horasPorMensajero.length === 0) return 0;
    return Number((metrics.totalEntregas / metrics.horasPorMensajero.length).toFixed(1));
  }, [metrics]);

  const promedioEquipoMinutos = useMemo(() => {
    return metrics?.promedioMinPorEntrega || 0;
  }, [metrics]);

  const promedioEquipoEntregasPorHora = useMemo(() => {
    if (!metrics || metrics.totalHoras === 0) return 0;
    return Number((metrics.totalEntregas / metrics.totalHoras).toFixed(2));
  }, [metrics]);

  const mensajeroMasRapido = useMemo(() => {
    if (!datosDesempenoMensajeros || datosDesempenoMensajeros.length === 0) return null;
    const conEntregas = datosDesempenoMensajeros.filter((m) => m.promedioMin > 0);
    if (conEntregas.length === 0) return null;
    return conEntregas.reduce((min, cur) => (cur.promedioMin < min.promedioMin ? cur : min), conEntregas[0]);
  }, [datosDesempenoMensajeros]);

  const mensajeroMayorVolumen = useMemo(() => {
    if (!datosDesempenoMensajeros || datosDesempenoMensajeros.length === 0) return null;
    return datosDesempenoMensajeros.reduce((max, cur) => (cur.entregas > max.entregas ? cur : max), datosDesempenoMensajeros[0]);
  }, [datosDesempenoMensajeros]);

  const mensajeroMayorProductividad = useMemo(() => {
    if (!datosDesempenoMensajeros || datosDesempenoMensajeros.length === 0) return null;
    const conRitmo = datosDesempenoMensajeros.filter((m) => m.entregasPorHora > 0);
    if (conRitmo.length === 0) return null;
    return conRitmo.reduce((max, cur) => (cur.entregasPorHora > max.entregasPorHora ? cur : max), conRitmo[0]);
  }, [datosDesempenoMensajeros]);

  const datosVelocidad = useMemo(() => {
    if (!metrics || !metrics.todasEntregas) return [];

    if (velocidadDimension === "mensajeros") {
      return datosDesempenoMensajeros.filter((item) => item.entregas > 0);
    } else {
      // Clientes
      const items = listaClientes.map((c, idx) => {
        const ent = metrics.todasEntregas.filter((e) => e.cliente === c.nombre);
        const totalMin = ent.reduce((s, e) => s + (e.duracionMin || 0), 0);
        const promedio = ent.length > 0 ? Math.round(totalMin / ent.length) : 0;
        return {
          label: c.nombre,
          sub: `${ent.length} pedidos`,
          promedioMin: promedio,
          entregas: ent.length,
          color: PALETTE[idx % PALETTE.length],
        };
      }).filter((item) => item.entregas > 0);

      return items;
    }
  }, [metrics, velocidadDimension, datosDesempenoMensajeros, listaClientes]);

  // Pantalla de carga
  if (cargando && !metrics) {
    return (
      <div
        id="dashboard-loading"
        className="w-full py-16 flex flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-[#E1E6EF]"
      >
        <RefreshCw size={28} className="animate-spin text-[#123E8F]" />
        <span className="text-sm font-medium text-[#6B7280]">
          Cargando rendimiento operativo y métricas interactivas...
        </span>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="w-full p-8 text-center bg-white rounded-2xl border border-[#E1E6EF]">
        <p className="text-sm text-[#6B7280]">No hay datos registrados aún para generar el rendimiento.</p>
      </div>
    );
  }

  // Día top general
  const diaTop = metrics.entregasPorDia.reduce(
    (max, cur) => (cur.entregas > (max?.entregas || 0) ? cur : max),
    metrics.entregasPorDia[0]
  );

  return (
    <div id="admin-analytics-dashboard" className="w-full flex flex-col gap-5">
      {/* ======================================================== */}
      {/* BARRA SUPERIOR: TÍTULO, ACCIÓN RÁPIDA DE TOTALIZAR       */}
      {/* ======================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#E1E6EF] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="bg-[#123E8F] text-white p-2.5 rounded-xl shadow-xs">
            <BarChart3 size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#0A2861] font-['Space_Grotesk'] leading-tight">
                Rendimiento y Métricas
              </h2>
              <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1">
                <CheckCircle2 size={11} />
                Interactivo con Totalización
              </span>
            </div>
            <p className="text-xs text-[#6B7280] font-['Inter'] mt-0.5">
              Escoge individualmente entre <strong>Clientes</strong> y <strong>Mensajeros</strong> en cada gráfica y activa el botón de <strong>Totalizar</strong> para consolidar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Botón rápido para activar totalización en todas las gráficas */}
          <button
            type="button"
            id="btn-activar-todas-totalizar"
            onClick={() => {
              setEntregasTotalizar(true);
              setHorasTotalizar(true);
              setMontoTotalizar(true);
              setVelocidadTotalizar(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A2861] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#CBD5E1] rounded-lg transition-colors cursor-pointer"
            title="Activar totalizar en todas las gráficas"
          >
            <SlidersHorizontal size={13} />
            <span>∑ Totalizar Todo</span>
          </button>

          <button
            id="refresh-dashboard-btn"
            type="button"
            onClick={onRefresh}
            disabled={cargando}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#123E8F] bg-[#123E8F]/5 hover:bg-[#123E8F]/10 border border-[#123E8F]/20 rounded-lg transition-colors cursor-pointer"
            title="Recargar métricas"
          >
            <RefreshCw size={13} className={cargando ? "animate-spin" : ""} />
            <span>{cargando ? "Actualizando..." : "Actualizar"}</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TARJETAS DE TOTALES GLOBALES (KPIs)                      */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Volumen total entregas */}
        <div
          id="kpi-card-entregas"
          className="bg-white p-4 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Total Entregas</span>
            <div className="p-1.5 rounded-lg bg-blue-50 text-[#123E8F]">
              <Package size={16} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#0A2861] font-['Space_Grotesk']">
              {metrics.totalEntregas}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-[#166534] font-medium mt-1">
              <TrendingUp size={12} />
              <span>Promedio: {metrics.promedioMinPorEntrega} min/pedido</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Total horas trabajadas */}
        <div
          id="kpi-card-horas"
          className="bg-white p-4 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Horas Totales</span>
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
              <Clock size={16} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#0A2861] font-['Space_Grotesk']">
              {metrics.totalHoras} h
            </div>
            <div className="text-[11px] text-[#6B7280] font-medium mt-1">
              En {listaMensajeros.length} mensajeros registrados
            </div>
          </div>
        </div>

        {/* KPI 3: Liquidación global */}
        <div
          id="kpi-card-monto"
          className="bg-white p-4 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Total a Liquidar</span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <DollarSign size={16} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-bold text-[#0A2861] font-['Space_Grotesk'] truncate">
              {moneda(metrics.totalMonto)}
            </div>
            <div className="text-[11px] text-amber-800 font-medium mt-1">
              Tarifas por horas cumplidas
            </div>
          </div>
        </div>

        {/* KPI 4: Clientes y Cobertura */}
        <div
          id="kpi-card-cobertura"
          className="bg-white p-4 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Clientes Activos</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Building2 size={16} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#0A2861] font-['Space_Grotesk']">
              {metrics.totalClientes}
            </div>
            <div className="text-[11px] text-[#6B7280] font-medium mt-1">
              {listaClientes.length} empresas vinculadas
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* GRÁFICA 1: VOLUMEN DE PEDIDOS DIARIOS                     */}
      {/* (Selector de Rango 7/14/30d + Total / Mensajero / Cliente)*/}
      {/* ======================================================== */}
      <div
        id="chart-entregas-por-dia-card"
        className="bg-white p-5 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col gap-4"
      >
        {/* Encabezado de la Gráfica con controles interactivos */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-2">
              <Package size={18} className="text-[#123E8F]" />
              <span className="text-base font-bold text-[#0A2861] font-['Space_Grotesk']">
                Volumen de Pedidos Diarios
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#123E8F] border border-blue-200">
                Últimos {entregasRango} días
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Flujo de pedidos diarios, tendencia de demanda y formas de pago
            </p>
          </div>

          {/* Barra de Controles para la Gráfica 1 */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Selector de Rango de Días: 7d | 14d | 30d */}
            <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
              <button
                type="button"
                id="btn-rango-7d"
                onClick={() => setEntregasRango("7")}
                className={`px-2 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  entregasRango === "7"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                7 días
              </button>
              <button
                type="button"
                id="btn-rango-14d"
                onClick={() => setEntregasRango("14")}
                className={`px-2 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  entregasRango === "14"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                14 días
              </button>
              <button
                type="button"
                id="btn-rango-30d"
                onClick={() => setEntregasRango("30")}
                className={`px-2 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  entregasRango === "30"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                30 días
              </button>
            </div>

            {/* Selector de Dimensión: [Total] | [Mensajeros] | [Clientes] */}
            <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
              <button
                type="button"
                id="entregas-dim-total"
                onClick={() => {
                  setEntregasDimension("total");
                  setEntregasFiltroItem("todos");
                }}
                className={`px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  entregasDimension === "total"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                Total
              </button>
              <button
                type="button"
                id="entregas-dim-mensajeros"
                onClick={() => {
                  setEntregasDimension("mensajeros");
                  setEntregasFiltroItem("todos");
                }}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  entregasDimension === "mensajeros"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Users size={12} />
                <span>Mensajeros</span>
              </button>
              <button
                type="button"
                id="entregas-dim-clientes"
                onClick={() => {
                  setEntregasDimension("clientes");
                  setEntregasFiltroItem("todos");
                }}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  entregasDimension === "clientes"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Building2 size={12} />
                <span>Clientes</span>
              </button>
            </div>

            {/* Selector específico cuando Mensajeros o Clientes está activo */}
            {entregasDimension === "mensajeros" && (
              <div className="relative">
                <select
                  id="select-filtro-mensajero-entregas"
                  value={entregasFiltroItem}
                  onChange={(e) => setEntregasFiltroItem(e.target.value)}
                  className="text-xs bg-white border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 pr-7 font-medium text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#123E8F] cursor-pointer appearance-none"
                >
                  <option value="todos">Todos los mensajeros</option>
                  {listaMensajeros.map((m) => (
                    <option key={m.usuario} value={m.usuario}>
                      {m.nombre} (@{m.usuario})
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2 top-2.5 text-gray-400 pointer-events-none" />
              </div>
            )}

            {entregasDimension === "clientes" && (
              <div className="relative">
                <select
                  id="select-filtro-cliente-entregas"
                  value={entregasFiltroItem}
                  onChange={(e) => setEntregasFiltroItem(e.target.value)}
                  className="text-xs bg-white border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 pr-7 font-medium text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#123E8F] cursor-pointer appearance-none"
                >
                  <option value="todos">Todos los clientes</option>
                  {listaClientes.map((c) => (
                    <option key={c.nombre} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2 top-2.5 text-gray-400 pointer-events-none" />
              </div>
            )}

            {/* Selector de Modo Visual: [Área] | [Barras] | [Por Pago] */}
            <div className="flex rounded-lg border border-[#E1E6EF] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => {
                  setEntregasModo("total");
                  setEntregasTipoGrafico("area");
                }}
                className={`px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  entregasModo === "total" && entregasTipoGrafico === "area"
                    ? "bg-[#123E8F] text-white"
                    : "bg-white text-[#6B7280] hover:bg-gray-50"
                }`}
                title="Ver curva de área continua"
              >
                Área
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntregasModo("total");
                  setEntregasTipoGrafico("barras");
                }}
                className={`px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  entregasModo === "total" && entregasTipoGrafico === "barras"
                    ? "bg-[#123E8F] text-white"
                    : "bg-white text-[#6B7280] hover:bg-gray-50"
                }`}
                title="Ver barras de volumen diario"
              >
                Barras
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntregasModo("metodosPago");
                }}
                className={`px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  entregasModo === "metodosPago"
                    ? "bg-[#123E8F] text-white"
                    : "bg-white text-[#6B7280] hover:bg-gray-50"
                }`}
                title="Ver desglose por forma de pago"
              >
                Por Pago
              </button>
            </div>
          </div>
        </div>

        {/* Resumen dinámico del filtro activo en entregas */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#F8FAFC] rounded-lg text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Filter size={13} className="text-[#123E8F]" />
            <span>
              Vista activa:{" "}
              <strong className="text-[#0A2861]">
                {entregasDimension === "total"
                  ? "Total General Consolidado"
                  : entregasDimension === "mensajeros"
                  ? entregasFiltroItem === "todos"
                    ? "Todos los Mensajeros"
                    : `Mensajero: ${listaMensajeros.find((m) => m.usuario === entregasFiltroItem)?.nombre || entregasFiltroItem}`
                  : entregasFiltroItem === "todos"
                  ? "Todos los Clientes"
                  : `Cliente: ${entregasFiltroItem}`}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-600">
              Total pedidos en {entregasRango} días: <strong className="text-[#0A2861]">{totalEntregasFiltradas}</strong>
            </span>
            <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded text-[11px] font-semibold border border-amber-200">
              Promedio diario: {promedioDiarioRango} pedidos/día
            </span>
          </div>
        </div>

        {/* Contenedor del gráfico Recharts */}
        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            {entregasModo === "metodosPago" ? (
              <BarChart
                data={datosEntregasRango}
                margin={{ top: 12, right: 15, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E8F0" }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                          <div className="font-bold text-amber-300 mb-1">{data.label}</div>
                          <div className="text-sm font-bold text-white mb-2">
                            Total del día: {data.entregas} pedidos
                          </div>
                          <div className="space-y-1 pt-1 border-t border-blue-800">
                            <div className="flex items-center justify-between gap-4 text-emerald-300">
                              <span>💵 Efectivo:</span>
                              <span className="font-semibold">{data.efectivoCount || 0}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-blue-300">
                              <span>💳 Datáfono:</span>
                              <span className="font-semibold">{data.datafonoCount || 0}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-purple-300">
                              <span>📲 Transferencia:</span>
                              <span className="font-semibold">{data.transferenciaCount || 0}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={Number(promedioDiarioRango)}
                  stroke="#D97706"
                  strokeDasharray="4 4"
                  label={{
                    value: `Promedio: ${promedioDiarioRango}`,
                    position: "top",
                    fill: "#B45309",
                    fontSize: 10,
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ fontSize: 11, paddingBottom: 6 }}
                />
                <Bar
                  dataKey="efectivoCount"
                  name="Efectivo"
                  stackId="pagos"
                  fill="#10B981"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={40}
                />
                <Bar
                  dataKey="datafonoCount"
                  name="Datáfono"
                  stackId="pagos"
                  fill="#3B82F6"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={40}
                />
                <Bar
                  dataKey="transferenciaCount"
                  name="Transferencia"
                  stackId="pagos"
                  fill="#8B5CF6"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            ) : entregasTipoGrafico === "area" ? (
              <AreaChart
                data={datosEntregasRango}
                margin={{ top: 12, right: 15, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorEntregasGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#123E8F" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#123E8F" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E8F0" }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                          <div className="font-bold text-amber-300 mb-1">{data.label}</div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-gray-200">Pedidos diarios:</span>
                            <span className="font-bold text-base text-white">{data.entregas}</span>
                          </div>
                          {data.duracionPromedio > 0 && (
                            <div className="text-[11px] text-gray-300 mt-1">
                              Promedio: {data.duracionPromedio} min/entrega
                            </div>
                          )}
                          <div className="mt-1 pt-1 border-t border-blue-800 text-[11px] text-slate-300 flex items-center justify-between">
                            <span>Promedio del período:</span>
                            <span className="font-bold text-amber-300">{promedioDiarioRango} ped/día</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={Number(promedioDiarioRango)}
                  stroke="#D97706"
                  strokeDasharray="4 4"
                  label={{
                    value: `Promedio: ${promedioDiarioRango} ped/día`,
                    position: "top",
                    fill: "#B45309",
                    fontSize: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="entregas"
                  name="Pedidos Diarios"
                  stroke="#123E8F"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorEntregasGrad)"
                  activeDot={{ r: 6, fill: "#123E8F", stroke: "#fff", strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={datosEntregasRango}
                margin={{ top: 12, right: 15, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E8F0" }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                          <div className="font-bold text-amber-300 mb-1">{data.label}</div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-gray-200">Pedidos del día:</span>
                            <span className="font-bold text-base">{data.entregas}</span>
                          </div>
                          {data.duracionPromedio > 0 && (
                            <div className="text-[11px] text-gray-300 mt-1">
                              Promedio: {data.duracionPromedio} min/entrega
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={Number(promedioDiarioRango)}
                  stroke="#D97706"
                  strokeDasharray="4 4"
                  label={{
                    value: `Promedio: ${promedioDiarioRango} ped/día`,
                    position: "top",
                    fill: "#B45309",
                    fontSize: 10,
                  }}
                />
                <Bar
                  dataKey="entregas"
                  name="Pedidos Diarios"
                  fill="#123E8F"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                >
                  {datosEntregasRango.map((entry, index) => (
                    <Cell
                      key={`cell-dia-${index}`}
                      fill={entry.entregas >= Number(promedioDiarioRango) ? "#123E8F" : "#60A5FA"}
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Resumen inferior del gráfico de días */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#F1F5F9] text-center">
          <div className="p-2.5 bg-[#F8FAFC] rounded-lg">
            <span className="text-[11px] text-[#6B7280] block">Promedio diario ({entregasRango}d)</span>
            <span className="text-sm font-bold text-[#0A2861]">
              {promedioDiarioRango} pedidos/día
            </span>
          </div>
          <div className="p-2.5 bg-[#F8FAFC] rounded-lg">
            <span className="text-[11px] text-[#6B7280] block">Total pedidos período</span>
            <span className="text-sm font-bold text-emerald-700">
              {totalEntregasFiltradas} pedidos
            </span>
          </div>
          <div className="p-2.5 bg-[#F8FAFC] rounded-lg">
            <span className="text-[11px] text-[#6B7280] block">Día pico</span>
            <span className="text-sm font-bold text-[#0A2861]">
              {diaPico ? `${diaPico.diaSemana} (${diaPico.entregas})` : "N/D"}
            </span>
          </div>
          <div className="p-2.5 bg-[#F8FAFC] rounded-lg text-left sm:text-center">
            <span className="text-[11px] text-[#6B7280] block">Métodos de pago</span>
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold mt-0.5">
              <span className="text-emerald-700">{totalesMetodosPago.ef} Ef</span>
              <span className="text-slate-400">·</span>
              <span className="text-blue-700">{totalesMetodosPago.dat} Dat</span>
              <span className="text-slate-400">·</span>
              <span className="text-purple-700">{totalesMetodosPago.tr} Tr</span>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* FILA 2: HORAS TRABAJADAS Y MONTOS / FACTURACIÓN          */}
      {/* (Ambas con selector [Mensajeros | Clientes] y [Totalizar])*/}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* ------------------------------------------------------ */}
        {/* GRÁFICA 2: HORAS TRABAJADAS (Mensajeros vs Clientes)   */}
        {/* ------------------------------------------------------ */}
        <div
          id="chart-horas-card"
          className="bg-white p-5 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between gap-4"
        >
          {/* Encabezado con controles de dimensión y totalización */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
            <div>
              <div className="flex items-center gap-1.5">
                <Clock size={16} className="text-indigo-600" />
                <span className="text-sm font-bold text-[#0A2861] font-['Space_Grotesk']">
                  Horas Trabajadas
                </span>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {horasDimension === "mensajeros" ? "Por mensajero en turnos" : "Por cliente contratante"}
              </p>
            </div>

            {/* Controles: Selector [Mensajeros | Clientes] + Totalizar */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
                <button
                  type="button"
                  id="horas-dim-mensajeros"
                  onClick={() => {
                    setHorasDimension("mensajeros");
                    setHorasFiltroItem("todos");
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                    horasDimension === "mensajeros"
                      ? "bg-[#123E8F] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Users size={12} />
                  <span>Mensajeros</span>
                </button>
                <button
                  type="button"
                  id="horas-dim-clientes"
                  onClick={() => {
                    setHorasDimension("clientes");
                    setHorasFiltroItem("todos");
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                    horasDimension === "clientes"
                      ? "bg-[#123E8F] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Building2 size={12} />
                  <span>Clientes</span>
                </button>
              </div>

              {/* Botón Totalizar */}
              <button
                type="button"
                id="toggle-totalizar-horas"
                onClick={() => setHorasTotalizar(!horasTotalizar)}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  horasTotalizar
                    ? "bg-[#0A2861] text-white border-[#0A2861]"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                }`}
                title="Mostrar barra con el Total General acumulado"
              >
                <span>∑ Totalizar</span>
              </button>
            </div>
          </div>

          {/* Filtro secundario de ítem */}
          <div className="flex items-center justify-between text-xs bg-[#F8FAFC] px-2.5 py-1.5 rounded-lg border border-slate-200">
            <span className="text-slate-600 font-medium">Filtrar {horasDimension}:</span>
            <select
              id="select-horas-filtro-item"
              value={horasFiltroItem}
              onChange={(e) => setHorasFiltroItem(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-medium text-slate-800 focus:outline-none"
            >
              <option value="todos">Todos los {horasDimension} (comparativa)</option>
              {horasDimension === "mensajeros"
                ? listaMensajeros.map((m) => (
                    <option key={m.usuario} value={m.usuario}>
                      {m.nombre} (@{m.usuario})
                    </option>
                  ))
                : listaClientes.map((c) => (
                    <option key={c.nombre} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))}
            </select>
          </div>

          {/* Gráfico de barras horizontales */}
          <div className="w-full h-[260px]">
            {datosHoras.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#6B7280]">
                No hay turnos ni horas registradas aún.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={datosHoras}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                  <XAxis
                    type="number"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    unit="h"
                  />
                  <YAxis
                    dataKey="label"
                    type="category"
                    stroke="#475569"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#E2E8F0" }}
                    width={110}
                    tickFormatter={(val) => (val.length > 15 ? val.slice(0, 13) + "..." : val)}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                            <div className="font-bold text-amber-300 mb-1">
                              {data.label} {data.sub ? `(${data.sub})` : ""}
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-gray-200">Horas trabajadas:</span>
                              <span className="font-bold text-base">{data.horas} h</span>
                            </div>
                            {data.entregas > 0 && (
                              <div className="flex items-center justify-between gap-4 mt-1">
                                <span className="text-gray-200">Entregas hechas:</span>
                                <span className="font-semibold">{data.entregas}</span>
                              </div>
                            )}
                            {data.monto > 0 && (
                              <div className="flex items-center justify-between gap-4 mt-1 pt-1 border-t border-blue-800">
                                <span className="text-gray-200">Monto generado:</span>
                                <span className="font-bold text-emerald-400">{moneda(data.monto)}</span>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="horas"
                    name="Horas"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={26}
                  >
                    {datosHoras.map((entry, index) => (
                      <Cell
                        key={`cell-h-${index}`}
                        fill={
                          entry.isTotal
                            ? "#0A2861"
                            : index % 2 === 0
                            ? "#123E8F"
                            : "#2563EB"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Mini tabla / resumen de horas */}
          <div className="space-y-1 pt-2 border-t border-[#F1F5F9]">
            {datosHoras.slice(0, 4).map((item) => (
              <div
                key={item.label}
                className={`flex items-center justify-between text-xs py-1 px-2 rounded-md ${
                  item.isTotal ? "bg-blue-50 font-bold border border-blue-200" : "hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.isTotal ? "bg-[#0A2861]" : "bg-blue-600"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-900 font-bold">{item.horas} h</span>
                  {item.monto > 0 && (
                    <span className="text-emerald-700 text-[11px]">{moneda(item.monto)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ------------------------------------------------------ */}
        {/* GRÁFICA 3: FACTURACIÓN & MONTOS (Clientes vs Mensajeros) */}
        {/* ------------------------------------------------------ */}
        <div
          id="chart-montos-card"
          className="bg-white p-5 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between gap-4"
        >
          {/* Encabezado con controles de dimensión y totalización */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
            <div>
              <div className="flex items-center gap-1.5">
                <DollarSign size={16} className="text-amber-600" />
                <span className="text-sm font-bold text-[#0A2861] font-['Space_Grotesk']">
                  Facturación & Liquidación
                </span>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {montoDimension === "clientes" ? "Cobro por cliente contratante" : "Liquidación de pagos por mensajero"}
              </p>
            </div>

            {/* Controles: Selector [Clientes | Mensajeros] + [Totalizar] */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
                <button
                  type="button"
                  id="monto-dim-clientes"
                  onClick={() => {
                    setMontoDimension("clientes");
                    setMontoFiltroItem("todos");
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                    montoDimension === "clientes"
                      ? "bg-[#123E8F] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Building2 size={12} />
                  <span>Clientes</span>
                </button>
                <button
                  type="button"
                  id="monto-dim-mensajeros"
                  onClick={() => {
                    setMontoDimension("mensajeros");
                    setMontoFiltroItem("todos");
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                    montoDimension === "mensajeros"
                      ? "bg-[#123E8F] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Users size={12} />
                  <span>Mensajeros</span>
                </button>
              </div>

              {/* Botón Totalizar */}
              <button
                type="button"
                id="toggle-totalizar-monto"
                onClick={() => setMontoTotalizar(!montoTotalizar)}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  montoTotalizar
                    ? "bg-[#0A2861] text-white border-[#0A2861]"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                }`}
                title="Mostrar barra con el Total General de dinero"
              >
                <span>∑ Totalizar</span>
              </button>

              {/* Toggle Barras / Distribución */}
              <div className="flex rounded-lg border border-[#E1E6EF] overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setMontoVista("barras")}
                  className={`px-2 py-1 font-medium cursor-pointer transition-colors ${
                    montoVista === "barras"
                      ? "bg-[#123E8F] text-white"
                      : "bg-white text-[#6B7280] hover:bg-gray-50"
                  }`}
                >
                  Barras
                </button>
                <button
                  type="button"
                  onClick={() => setMontoVista("pie")}
                  className={`px-2 py-1 font-medium cursor-pointer transition-colors ${
                    montoVista === "pie"
                      ? "bg-[#123E8F] text-white"
                      : "bg-white text-[#6B7280] hover:bg-gray-50"
                  }`}
                >
                  % Pie
                </button>
              </div>
            </div>
          </div>

          {/* Filtro secundario de ítem */}
          <div className="flex items-center justify-between text-xs bg-[#F8FAFC] px-2.5 py-1.5 rounded-lg border border-slate-200">
            <span className="text-slate-600 font-medium">Filtrar {montoDimension}:</span>
            <select
              id="select-monto-filtro-item"
              value={montoFiltroItem}
              onChange={(e) => setMontoFiltroItem(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 font-medium text-slate-800 focus:outline-none"
            >
              <option value="todos">Todos los {montoDimension} (comparativa)</option>
              {montoDimension === "clientes"
                ? listaClientes.map((c) => (
                    <option key={c.nombre} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))
                : listaMensajeros.map((m) => (
                    <option key={m.usuario} value={m.usuario}>
                      {m.nombre} (@{m.usuario})
                    </option>
                  ))}
            </select>
          </div>

          {/* Gráfico de Montos */}
          <div className="w-full h-[260px]">
            {datosMonto.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#6B7280]">
                No hay registros con montos o tarifas aún.
              </div>
            ) : montoVista === "barras" ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={datosMonto}
                  margin={{ top: 10, right: 10, left: -10, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    tick={{ fill: "#475569" }}
                    tickFormatter={(val) => (val.length > 14 ? val.slice(0, 12) + "..." : val)}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                            <div className="font-bold text-amber-300 mb-1">{data.label}</div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-gray-200">Monto total:</span>
                              <span className="font-bold text-base text-emerald-300">{moneda(data.valor)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 mt-1">
                              <span className="text-gray-200">Horas trabajadas:</span>
                              <span className="font-semibold">{data.horas} h</span>
                            </div>
                            {data.tarifa > 0 && (
                              <div className="flex items-center justify-between gap-4 mt-1 text-gray-300">
                                <span>Tarifa:</span>
                                <span>{moneda(data.tarifa)}/h</span>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="valor"
                    name="Monto"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  >
                    {datosMonto.map((entry, index) => (
                      <Cell
                        key={`cell-monto-${index}`}
                        fill={entry.isTotal ? "#0A2861" : entry.color}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={datosMonto.filter((d) => !d.isTotal)}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="valor"
                    nameKey="label"
                  >
                    {datosMonto.filter((d) => !d.isTotal).map((entry, index) => (
                      <Cell key={`cell-pie-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#0A2861] text-white p-2.5 rounded-lg shadow-lg text-xs font-['Inter']">
                            <div className="font-bold text-amber-300">{data.label}</div>
                            <div className="mt-1 text-emerald-300 font-bold text-sm">
                              {moneda(data.valor)}
                            </div>
                            <div className="text-gray-300 text-[11px]">
                              Horas: {data.horas} h
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val) => <span className="text-[11px] text-gray-700">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Resumen de Montos con Totalizador */}
          <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
            <span className="text-slate-600">
              Total {montoDimension === "clientes" ? "facturado" : "liquidado"}:
            </span>
            <span className="text-sm font-bold text-emerald-700">
              {moneda(sumaMontoFiltrado)}
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* GRÁFICA 4: DESEMPEÑO PROMEDIO DE LOS MENSAJEROS          */}
      {/* (Análisis de Productividad, Velocidad y Tasa de Entrega) */}
      {/* ======================================================== */}
      <div
        id="chart-desempeno-mensajeros-card"
        className="bg-white p-5 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col gap-5"
      >
        {/* Encabezado con selector de métricas y filtro */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                <Trophy size={18} />
              </div>
              <span className="text-base font-bold text-[#0A2861] font-['Space_Grotesk']">
                Desempeño Promedio de los Mensajeros
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Comparativa vs Promedio Equipo
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Evaluación de volumen, velocidad promedio de entrega y ritmo operativo (pedidos/hora)
            </p>
          </div>

          {/* Controles interactivos: Métrica + Filtro Mensajero + Promedio */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Selector de Métrica */}
            <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
              <button
                type="button"
                id="btn-desempeno-productividad"
                onClick={() => setDesempenoMetrica("productividad")}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  desempenoMetrica === "productividad"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Zap size={12} />
                <span>Productividad</span>
              </button>
              <button
                type="button"
                id="btn-desempeno-velocidad"
                onClick={() => setDesempenoMetrica("velocidad")}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  desempenoMetrica === "velocidad"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Timer size={12} />
                <span>Velocidad (Minutos)</span>
              </button>
              <button
                type="button"
                id="btn-desempeno-volumen"
                onClick={() => setDesempenoMetrica("volumen_horas")}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  desempenoMetrica === "volumen_horas"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Clock size={12} />
                <span>Volumen vs Horas</span>
              </button>
            </div>

            {/* Filtro individual de mensajero */}
            <div className="relative">
              <select
                id="select-desempeno-mensajero"
                value={desempenoFiltroMensajero}
                onChange={(e) => setDesempenoFiltroMensajero(e.target.value)}
                className="text-xs bg-white border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 pr-7 font-medium text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#123E8F] cursor-pointer appearance-none"
              >
                <option value="todos">Todos los mensajeros</option>
                {listaMensajeros.map((m) => (
                  <option key={m.usuario} value={m.usuario}>
                    {m.nombre} (@{m.usuario})
                  </option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute right-2 top-2.5 text-gray-400 pointer-events-none" />
            </div>

            {/* Toggle Promedio del Equipo */}
            <button
              type="button"
              id="toggle-promedio-equipo"
              onClick={() => setDesempenoMostrarPromedio(!desempenoMostrarPromedio)}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                desempenoMostrarPromedio
                  ? "bg-[#0A2861] text-white border-[#0A2861]"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
              }`}
              title="Mostrar línea de referencia con el promedio del equipo"
            >
              <span>∑ Línea de Promedio</span>
            </button>
          </div>
        </div>

        {/* 4 Tarjetas de Rendimiento y Benchmarks del Equipo */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Card 1: Promedio General del Equipo */}
          <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50/60 rounded-xl border border-blue-200">
            <span className="text-[11px] font-semibold text-blue-900 block">
              Promedio General Equipo
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-[#0A2861] font-['Space_Grotesk']">
                {promedioEquipoEntregas}
              </span>
              <span className="text-xs text-blue-700 font-medium">pedidos/mensajero</span>
            </div>
            <div className="mt-1 text-[11px] text-blue-800 font-medium flex items-center gap-1">
              <Timer size={11} />
              <span>{promedioEquipoMinutos} min prom. por pedido</span>
            </div>
          </div>

          {/* Card 2: Mensajero Más Veloz */}
          <div className="p-3 bg-gradient-to-br from-emerald-50 to-teal-50/60 rounded-xl border border-emerald-200">
            <span className="text-[11px] font-semibold text-emerald-900 block">
              ⚡ Mensajero Más Veloz
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-base font-bold text-emerald-950 truncate max-w-[120px]">
                {mensajeroMasRapido ? mensajeroMasRapido.nombre : "Sin datos"}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-emerald-800 font-semibold flex items-center gap-1">
              <span>{mensajeroMasRapido ? `${mensajeroMasRapido.promedioMin} min/entrega` : "N/D"}</span>
              {mensajeroMasRapido && (
                <span className="text-emerald-600 font-normal">({mensajeroMasRapido.entregas} pedidos)</span>
              )}
            </div>
          </div>

          {/* Card 3: Mayor Volumen de Entregas */}
          <div className="p-3 bg-gradient-to-br from-amber-50 to-orange-50/60 rounded-xl border border-amber-200">
            <span className="text-[11px] font-semibold text-amber-900 block">
              📦 Mayor Volumen
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-base font-bold text-amber-950 truncate max-w-[120px]">
                {mensajeroMayorVolumen ? mensajeroMayorVolumen.nombre : "Sin datos"}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-amber-800 font-semibold flex items-center gap-1">
              <span>{mensajeroMayorVolumen ? `${mensajeroMayorVolumen.entregas} pedidos` : "N/D"}</span>
              {mensajeroMayorVolumen && (
                <span className="text-amber-600 font-normal">({mensajeroMayorVolumen.horas}h laboradas)</span>
              )}
            </div>
          </div>

          {/* Card 4: Mayor Ritmo de Despachos */}
          <div className="p-3 bg-gradient-to-br from-purple-50 to-fuchsia-50/60 rounded-xl border border-purple-200">
            <span className="text-[11px] font-semibold text-purple-900 block">
              🚀 Mayor Ritmo (Pedidos/Hora)
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-base font-bold text-purple-950 truncate max-w-[120px]">
                {mensajeroMayorProductividad ? mensajeroMayorProductividad.nombre : "Sin datos"}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-purple-800 font-semibold flex items-center gap-1">
              <span>{mensajeroMayorProductividad ? `${mensajeroMayorProductividad.entregasPorHora} ped/h` : "N/D"}</span>
              <span className="text-purple-600 font-normal">
                (promedio equipo: {promedioEquipoEntregasPorHora})
              </span>
            </div>
          </div>
        </div>

        {/* Gráfico Recharts de Desempeño */}
        <div className="w-full h-[290px]">
          {datosDesempenoMensajeros.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#6B7280]">
              No hay registros de mensajeros para graficar el desempeño promedio.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {desempenoMetrica === "productividad" ? (
                <ComposedChart
                  data={datosDesempenoMensajeros}
                  margin={{ top: 15, right: 20, left: -10, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    tick={{ fill: "#475569" }}
                    tickFormatter={(val) => (val.length > 14 ? val.slice(0, 12) + "..." : val)}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                            <div className="font-bold text-amber-300 text-sm">{data.nombre}</div>
                            <div className="text-gray-300 text-[11px] mb-2">{data.sub}</div>
                            <div className="space-y-1 pt-1 border-t border-blue-800">
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-gray-200">Pedidos Entregados:</span>
                                <span className="font-bold text-base text-white">{data.entregas}</span>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-emerald-300">
                                <span>Ritmo de entrega:</span>
                                <span className="font-bold">{data.entregasPorHora} ped/h</span>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-blue-200">
                                <span>Tiempo promedio:</span>
                                <span>{data.promedioMin} min/pedido</span>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-gray-300">
                                <span>Horas trabajadas:</span>
                                <span>{data.horas} h</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  {desempenoMostrarPromedio && promedioEquipoEntregas > 0 && (
                    <ReferenceLine
                      y={promedioEquipoEntregas}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      label={{
                        value: `Promedio Equipo: ${promedioEquipoEntregas} ped`,
                        position: "top",
                        fill: "#B45309",
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ fontSize: 11, paddingBottom: 6 }}
                  />
                  <Bar
                    dataKey="entregas"
                    name="Pedidos Entregados"
                    fill="#123E8F"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={45}
                  >
                    {datosDesempenoMensajeros.map((entry, index) => (
                      <Cell
                        key={`cell-prod-${index}`}
                        fill={entry.entregas >= promedioEquipoEntregas ? "#123E8F" : "#3B82F6"}
                      />
                    ))}
                  </Bar>
                  <Line
                    type="monotone"
                    dataKey="entregasPorHora"
                    name="Tasa Pedidos / Hora"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#0D9488", strokeWidth: 2, stroke: "#fff" }}
                  />
                </ComposedChart>
              ) : desempenoMetrica === "velocidad" ? (
                <BarChart
                  data={datosDesempenoMensajeros}
                  margin={{ top: 15, right: 15, left: -10, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    tick={{ fill: "#475569" }}
                    tickFormatter={(val) => (val.length > 14 ? val.slice(0, 12) + "..." : val)}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    unit="m"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                            <div className="font-bold text-amber-300 text-sm">{data.nombre}</div>
                            <div className="text-gray-300 text-[11px] mb-2">{data.sub}</div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-gray-200">Tiempo promedio:</span>
                              <span className="font-bold text-base text-white">{data.promedioMin} min</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-emerald-300 mt-1">
                              <span>Pedidos entregados:</span>
                              <span className="font-semibold">{data.entregas}</span>
                            </div>
                            {promedioEquipoMinutos > 0 && (
                              <div className="flex items-center justify-between gap-4 text-amber-200 mt-1 pt-1 border-t border-blue-800">
                                <span>Promedio del equipo:</span>
                                <span>{promedioEquipoMinutos} min</span>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  {desempenoMostrarPromedio && promedioEquipoMinutos > 0 && (
                    <ReferenceLine
                      y={promedioEquipoMinutos}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      label={{
                        value: `Promedio Equipo: ${promedioEquipoMinutos} min`,
                        position: "top",
                        fill: "#B45309",
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Bar
                    dataKey="promedioMin"
                    name="Minutos por Entrega"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={45}
                  >
                    {datosDesempenoMensajeros.map((entry, index) => (
                      <Cell
                        key={`cell-vel-${index}`}
                        fill={
                          entry.promedioMin > 0 && entry.promedioMin <= promedioEquipoMinutos
                            ? "#059669"
                            : "#2563EB"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <BarChart
                  data={datosDesempenoMensajeros}
                  margin={{ top: 15, right: 15, left: -10, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    tick={{ fill: "#475569" }}
                    tickFormatter={(val) => (val.length > 14 ? val.slice(0, 12) + "..." : val)}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#0A2861] text-white p-3 rounded-lg shadow-lg text-xs font-['Inter']">
                            <div className="font-bold text-amber-300 text-sm">{data.nombre}</div>
                            <div className="text-gray-300 text-[11px] mb-2">{data.sub}</div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-gray-200">Pedidos entregados:</span>
                              <span className="font-bold text-emerald-300 text-sm">{data.entregas}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 mt-1">
                              <span className="text-gray-200">Horas de turno:</span>
                              <span className="font-bold text-indigo-300">{data.horas} h</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-amber-200 mt-1 pt-1 border-t border-blue-800">
                              <span>Tasa promedio:</span>
                              <span>{data.entregasPorHora} pedidos/hora</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ fontSize: 11, paddingBottom: 6 }}
                  />
                  <Bar
                    dataKey="entregas"
                    name="Pedidos Entregados"
                    fill="#123E8F"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={38}
                  />
                  <Bar
                    dataKey="horas"
                    name="Horas de Turno"
                    fill="#6366F1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={38}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>

        {/* Fichas individuales de desempeño de cada mensajero */}
        <div className="pt-3 border-t border-[#F1F5F9] flex flex-col gap-2">
          <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>Desglose Individual vs Promedio del Equipo</span>
            <span className="text-slate-400 font-normal">
              Mostrando {datosDesempenoMensajeros.length} mensajero(s)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {datosDesempenoMensajeros.map((m) => {
              const esSobrePromedio = m.entregas >= promedioEquipoEntregas;
              const esVeloz = m.promedioMin > 0 && m.promedioMin <= promedioEquipoMinutos;

              return (
                <div
                  key={m.usuario}
                  className="p-3 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between gap-2 shadow-2xs hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#0A2861] block leading-tight">
                        {m.nombre}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {m.sub}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${
                        esSobrePromedio
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-blue-100 text-blue-800 border border-blue-200"
                      }`}
                    >
                      {esSobrePromedio ? (
                        <>
                          <CheckCheck size={10} />
                          <span>Alto Rendimiento</span>
                        </>
                      ) : (
                        <span>En Operación</span>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-slate-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Pedidos</span>
                      <span className="text-xs font-bold text-slate-800">{m.entregas}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Ritmo</span>
                      <span className="text-xs font-bold text-emerald-700">{m.entregasPorHora} ped/h</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Tiempo</span>
                      <span className={`text-xs font-bold ${esVeloz ? "text-emerald-700" : "text-blue-700"}`}>
                        {m.promedioMin > 0 ? `${m.promedioMin}m` : "-"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
