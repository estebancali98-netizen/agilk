import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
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
  // ESTADO DE CONTROLES: Gráfica 1 (Volumen de Entregas por Día)
  // -------------------------------------------------------------
  const [entregasDimension, setEntregasDimension] = useState<"total" | "mensajeros" | "clientes">("total");
  const [entregasFiltroItem, setEntregasFiltroItem] = useState<string>("todos");
  const [entregasTotalizar, setEntregasTotalizar] = useState<boolean>(true);
  const [entregasTipoGrafico, setEntregasTipoGrafico] = useState<"area" | "barras">("area");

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
  // ESTADO DE CONTROLES: Gráfica 4 (Velocidad & Minutos por Entrega)
  // -------------------------------------------------------------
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
  // CÁLCULO DINÁMICO: GRÁFICA 1 (Entregas por Día)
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

    // Mapear sobre los 7 días ya estandarizados en metrics.entregasPorDia
    return metrics.entregasPorDia.map((baseDia) => {
      const delDia = filtradas.filter(
        (e) => e.fechaIso && e.fechaIso.slice(0, 10) === baseDia.fecha
      );
      const totalMin = delDia.reduce((acc, cur) => acc + (cur.duracionMin || 0), 0);
      return {
        ...baseDia,
        entregas: delDia.length,
        duracionPromedio: delDia.length > 0 ? Math.round(totalMin / delDia.length) : 0,
        totalPlataforma: baseDia.entregas, // Para comparar con el total general si totalizar está activo
      };
    });
  }, [metrics, entregasDimension, entregasFiltroItem]);

  const totalEntregasFiltradas = useMemo(() => {
    return datosEntregasPorDia.reduce((acc, cur) => acc + cur.entregas, 0);
  }, [datosEntregasPorDia]);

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
  // CÁLCULO DINÁMICO: GRÁFICA 4 (Velocidad Minutos por Entrega)
  // -------------------------------------------------------------
  const datosVelocidad = useMemo(() => {
    if (!metrics || !metrics.todasEntregas) return [];

    if (velocidadDimension === "mensajeros") {
      const items = listaMensajeros.map((m, idx) => {
        const ent = metrics.todasEntregas.filter((e) => e.usuario === m.usuario);
        const totalMin = ent.reduce((s, e) => s + (e.duracionMin || 0), 0);
        const promedio = ent.length > 0 ? Math.round(totalMin / ent.length) : 0;
        return {
          label: m.nombre,
          sub: `@${m.usuario}`,
          promedioMin: promedio,
          entregas: ent.length,
          color: PALETTE[idx % PALETTE.length],
        };
      }).filter((item) => item.entregas > 0);

      return items;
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
  }, [metrics, velocidadDimension, listaMensajeros, listaClientes]);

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
      {/* GRÁFICA 1: VOLUMEN DE ENTREGAS POR DÍA                   */}
      {/* (Selector: Total / Mensajeros / Clientes + Totalizar)     */}
      {/* ======================================================== */}
      <div
        id="chart-entregas-por-dia-card"
        className="bg-white p-5 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col gap-4"
      >
        {/* Encabezado de la Gráfica con controles interactivos */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-2">
              <Package size={17} className="text-[#123E8F]" />
              <span className="text-sm font-bold text-[#0A2861] font-['Space_Grotesk']">
                Volumen de Entregas por Día
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#123E8F] border border-blue-200">
                Últimos 7 días
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Escoge visualizar el total o filtrar por un mensajero o cliente específico
            </p>
          </div>

          {/* Barra de Controles para la Gráfica 1 */}
          <div className="flex flex-wrap items-center gap-2">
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
                ∑ Totalizar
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
                  <option value="todos">Todos los mensajeros (Totalizado)</option>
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
                  <option value="todos">Todos los clientes (Totalizado)</option>
                  {listaClientes.map((c) => (
                    <option key={c.nombre} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2 top-2.5 text-gray-400 pointer-events-none" />
              </div>
            )}

            {/* Botón Totalizar También (si se seleccionó un filtro específico) */}
            {entregasFiltroItem !== "todos" && (
              <button
                type="button"
                id="toggle-totalizar-entregas"
                onClick={() => setEntregasTotalizar(!entregasTotalizar)}
                className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                  entregasTotalizar
                    ? "bg-amber-50 text-amber-800 border-amber-300"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                }`}
                title="Mostrar la línea del Total General para comparar"
              >
                <span>∑ Comparar Total</span>
              </button>
            )}

            {/* Alternar Área vs Barras */}
            <div className="flex rounded-lg border border-[#E1E6EF] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setEntregasTipoGrafico("area")}
                className={`px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  entregasTipoGrafico === "area"
                    ? "bg-[#123E8F] text-white"
                    : "bg-white text-[#6B7280] hover:bg-gray-50"
                }`}
              >
                Área
              </button>
              <button
                type="button"
                onClick={() => setEntregasTipoGrafico("barras")}
                className={`px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  entregasTipoGrafico === "barras"
                    ? "bg-[#123E8F] text-white"
                    : "bg-white text-[#6B7280] hover:bg-gray-50"
                }`}
              >
                Barras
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
              Total entregas en periodo: <strong className="text-[#0A2861]">{totalEntregasFiltradas}</strong>
            </span>
            {entregasTotalizar && entregasFiltroItem !== "todos" && (
              <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded text-[11px] font-semibold border border-amber-200">
                Línea dorada = Total General ({metrics.totalEntregas})
              </span>
            )}
          </div>
        </div>

        {/* Contenedor del gráfico */}
        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            {entregasTipoGrafico === "area" ? (
              <AreaChart
                data={datosEntregasPorDia}
                margin={{ top: 10, right: 15, left: -20, bottom: 0 }}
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
                            <span className="text-gray-200">Entregas seleccionadas:</span>
                            <span className="font-bold text-base text-white">{data.entregas}</span>
                          </div>
                          {entregasTotalizar && entregasFiltroItem !== "todos" && (
                            <div className="flex items-center justify-between gap-4 text-amber-200 mt-1 pt-1 border-t border-blue-800">
                              <span>Total General del día:</span>
                              <span className="font-bold">{data.totalPlataforma || data.entregas}</span>
                            </div>
                          )}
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
                {/* Si totalizar está activo y se filtró algo específico, mostrar el total de fondo */}
                {entregasTotalizar && entregasFiltroItem !== "todos" && (
                  <Area
                    type="monotone"
                    dataKey="totalPlataforma"
                    name="Total Plataforma"
                    stroke="#D97706"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="#FEF3C7"
                    fillOpacity={0.2}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="entregas"
                  name="Entregas"
                  stroke="#123E8F"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorEntregasGrad)"
                  activeDot={{ r: 6, fill: "#123E8F", stroke: "#fff", strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={datosEntregasPorDia}
                margin={{ top: 10, right: 15, left: -20, bottom: 0 }}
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
                            <span className="text-gray-200">Entregas:</span>
                            <span className="font-bold text-base">{data.entregas}</span>
                          </div>
                          {entregasTotalizar && entregasFiltroItem !== "todos" && (
                            <div className="flex items-center justify-between gap-4 text-amber-200 mt-1 pt-1 border-t border-blue-800">
                              <span>Total General del día:</span>
                              <span className="font-bold">{data.totalPlataforma || data.entregas}</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {entregasTotalizar && entregasFiltroItem !== "todos" && (
                  <Bar
                    dataKey="totalPlataforma"
                    name="Total Plataforma"
                    fill="#D97706"
                    opacity={0.3}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={40}
                  />
                )}
                <Bar
                  dataKey="entregas"
                  name="Entregas"
                  fill="#123E8F"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Resumen inferior del gráfico de días */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F1F5F9] text-center">
          <div className="p-2 bg-[#F8FAFC] rounded-lg">
            <span className="text-[11px] text-[#6B7280] block">Promedio diario filtrado</span>
            <span className="text-sm font-bold text-[#0A2861]">
              {(totalEntregasFiltradas / Math.max(datosEntregasPorDia.length, 1)).toFixed(1)} pedidos/día
            </span>
          </div>
          <div className="p-2 bg-[#F8FAFC] rounded-lg">
            <span className="text-[11px] text-[#6B7280] block">Días con despacho</span>
            <span className="text-sm font-bold text-[#0A2861]">
              {datosEntregasPorDia.filter((d) => d.entregas > 0).length} / {datosEntregasPorDia.length}
            </span>
          </div>
          <div className="p-2 bg-[#F8FAFC] rounded-lg">
            <span className="text-[11px] text-[#6B7280] block">Día pico</span>
            <span className="text-sm font-bold text-[#0A2861]">
              {diaTop ? `${diaTop.diaSemana} (${diaTop.entregas})` : "N/D"}
            </span>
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
      {/* GRÁFICA 4: TIEMPO PROMEDIO POR ENTREGA (VELOCIDAD)       */}
      {/* (Selector: [Mensajeros | Clientes] + Totalizar promedio)  */}
      {/* ======================================================== */}
      <div
        id="chart-velocidad-card"
        className="bg-white p-5 rounded-xl border border-[#E1E6EF] shadow-xs flex flex-col justify-between gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-1.5">
              <TrendingUp size={16} className="text-emerald-600" />
              <span className="text-sm font-bold text-[#0A2861] font-['Space_Grotesk']">
                Rendimiento de Entrega (Minutos Promedio)
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Duración promedio por cada despacho completado
            </p>
          </div>

          {/* Selector [Mensajeros | Clientes] y [Totalizar promedio] */}
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-[#CBD5E1] p-0.5 bg-[#F8FAFC] text-xs">
              <button
                type="button"
                id="vel-dim-mensajeros"
                onClick={() => setVelocidadDimension("mensajeros")}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  velocidadDimension === "mensajeros"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Users size={12} />
                <span>Mensajeros</span>
              </button>
              <button
                type="button"
                id="vel-dim-clientes"
                onClick={() => setVelocidadDimension("clientes")}
                className={`flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  velocidadDimension === "clientes"
                    ? "bg-[#123E8F] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Building2 size={12} />
                <span>Clientes</span>
              </button>
            </div>

            {/* Totalizar promedio como referencia */}
            <button
              type="button"
              id="toggle-totalizar-velocidad"
              onClick={() => setVelocidadTotalizar(!velocidadTotalizar)}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                velocidadTotalizar
                  ? "bg-[#0A2861] text-white border-[#0A2861]"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
              }`}
              title="Mostrar línea de promedio global de la plataforma"
            >
              <span>∑ Promedio Global ({metrics.promedioMinPorEntrega} min)</span>
            </button>
          </div>
        </div>

        <div className="w-full h-[240px]">
          {datosVelocidad.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#6B7280]">
              No hay pedidos finalizados para medir duración promedio.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={datosVelocidad}
                margin={{ top: 15, right: 15, left: -10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  tick={{ fill: "#475569" }}
                  tickFormatter={(val) => (val.length > 15 ? val.slice(0, 13) + "..." : val)}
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
                          <div className="font-bold text-amber-300 mb-1">{data.label}</div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-gray-200">Promedio de entrega:</span>
                            <span className="font-bold text-base text-white">{data.promedioMin} min</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-gray-300 mt-1">
                            <span>Despachos realizados:</span>
                            <span>{data.entregas}</span>
                          </div>
                          {velocidadTotalizar && (
                            <div className="flex items-center justify-between gap-4 text-emerald-300 mt-1 pt-1 border-t border-blue-800">
                              <span>Promedio de la plataforma:</span>
                              <span>{metrics.promedioMinPorEntrega} min</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {velocidadTotalizar && metrics.promedioMinPorEntrega > 0 && (
                  <ReferenceLine
                    y={metrics.promedioMinPorEntrega}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    label={{
                      value: `Promedio Plataforma: ${metrics.promedioMinPorEntrega} min`,
                      position: "top",
                      fill: "#B45309",
                      fontSize: 11,
                    }}
                  />
                )}
                <Bar
                  dataKey="promedioMin"
                  name="Minutos"
                  fill="#0D9488"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                >
                  {datosVelocidad.map((entry, index) => (
                    <Cell key={`cell-vel-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
