import React, { useState, useMemo } from "react";
import {
  Trophy,
  Award,
  Medal,
  TrendingUp,
  Clock,
  Package,
  Zap,
  CheckCircle2,
  Calendar,
  Search,
  ArrowUpDown,
  Download,
  FileText,
  User,
  ExternalLink,
  ChevronRight,
  Filter,
  Sparkles,
  Flame,
  CheckCheck,
  Building2,
  Timer,
} from "lucide-react";
import { DashboardMetricsData, RawEntregaItem, RawTurnoItem } from "../types";
import { TOKENS, moneda } from "./Common";

export interface CourierRankingItem {
  posicion: number;
  usuario: string;
  nombre: string;
  entregas: number;
  promedioMin: number;
  horas: number;
  entregasPorHora: number;
  monto: number;
  score: number;
  clientesDistintos: number;
  metodosPago: {
    efectivo: number;
    datafono: number;
    transferencia: number;
  };
  tendencia: "subiendo" | "estable" | "bajando";
}

interface Props {
  metrics: DashboardMetricsData | null;
  cargando?: boolean;
  onAbrirReporteMensajero?: (usuario: string) => void;
  onVerCalendarioMensajero?: (usuario: string) => void;
}

export const AdminTopCouriersList: React.FC<Props> = ({
  metrics,
  cargando = false,
  onAbrirReporteMensajero,
  onVerCalendarioMensajero,
}) => {
  // Filtros interactivos
  const [criterioOrden, setCriterioOrden] = useState<
    "score" | "entregas" | "velocidad" | "ritmo"
  >("score");
  const [periodo, setPeriodo] = useState<"todo" | "mes" | "semana" | "hoy">("todo");
  const [busqueda, setBusqueda] = useState<string>("");
  const [vistaModo, setVistaModo] = useState<"completo" | "tabla" | "podio">("completo");

  // Calcular ranking en tiempo real basado en métricas y período
  const rankingMensajeros = useMemo<CourierRankingItem[]>(() => {
    if (!metrics) return [];

    const todasEntregas = metrics.todasEntregas || [];
    const todosTurnos = metrics.todosTurnos || [];
    const usuariosList = metrics.listaMensajeros || [];

    // Calcular rango de fechas según período
    const ahora = new Date();
    let fechaInicioFiltro: string | null = null;

    if (periodo === "hoy") {
      fechaInicioFiltro = ahora.toISOString().slice(0, 10);
    } else if (periodo === "semana") {
      const d = new Date(ahora);
      const diaSem = d.getDay();
      const diffLunes = diaSem === 0 ? -6 : 1 - diaSem;
      d.setDate(d.getDate() + diffLunes);
      fechaInicioFiltro = d.toISOString().slice(0, 10);
    } else if (periodo === "mes") {
      const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
      fechaInicioFiltro = inicioMes.toISOString().slice(0, 10);
    }

    // Filtrar entregas y turnos
    const entregasFiltradas = todasEntregas.filter((e) => {
      if (!fechaInicioFiltro) return true;
      const fIso = e.fechaIso ? e.fechaIso.slice(0, 10) : "";
      return fIso >= fechaInicioFiltro;
    });

    const turnosFiltrados = todosTurnos.filter((t) => {
      if (!fechaInicioFiltro) return true;
      const fIso = t.fechaIso ? t.fechaIso.slice(0, 10) : "";
      return fIso >= fechaInicioFiltro;
    });

    // Construir mapa de mensajeros
    const statsPorUsuario: Record<
      string,
      {
        nombre: string;
        entregasCount: number;
        duracionTotalMin: number;
        horasTotal: number;
        montoTotal: number;
        clientesSet: Set<string>;
        efectivoCount: number;
        datafonoCount: number;
        transferenciaCount: number;
      }
    > = {};

    // Inicializar con la lista de mensajeros conocidos
    usuariosList.forEach((u) => {
      statsPorUsuario[u.usuario] = {
        nombre: u.nombre || `@${u.usuario}`,
        entregasCount: 0,
        duracionTotalMin: 0,
        horasTotal: 0,
        montoTotal: 0,
        clientesSet: new Set<string>(),
        efectivoCount: 0,
        datafonoCount: 0,
        transferenciaCount: 0,
      };
    });

    // Agregar datos de entregas
    entregasFiltradas.forEach((e) => {
      const u = e.usuario;
      if (!statsPorUsuario[u]) {
        statsPorUsuario[u] = {
          nombre: e.nombreMensajero || `@${u}`,
          entregasCount: 0,
          duracionTotalMin: 0,
          horasTotal: 0,
          montoTotal: 0,
          clientesSet: new Set<string>(),
          efectivoCount: 0,
          datafonoCount: 0,
          transferenciaCount: 0,
        };
      }
      statsPorUsuario[u].entregasCount += 1;
      statsPorUsuario[u].duracionTotalMin += e.duracionMin || 0;
      if (e.cliente) statsPorUsuario[u].clientesSet.add(e.cliente);

      const mp = (e.metodoPago || "").toLowerCase();
      if (mp.includes("efect") || mp === "cash") statsPorUsuario[u].efectivoCount++;
      else if (mp.includes("dataf") || mp.includes("tarj")) statsPorUsuario[u].datafonoCount++;
      else if (mp.includes("trans") || mp.includes("nequi") || mp.includes("davi")) statsPorUsuario[u].transferenciaCount++;
      else statsPorUsuario[u].efectivoCount++;
    });

    // Agregar datos de turnos
    turnosFiltrados.forEach((t) => {
      const u = t.usuario;
      if (!statsPorUsuario[u]) {
        statsPorUsuario[u] = {
          nombre: `@${u}`,
          entregasCount: 0,
          duracionTotalMin: 0,
          horasTotal: 0,
          montoTotal: 0,
          clientesSet: new Set<string>(),
          efectivoCount: 0,
          datafonoCount: 0,
          transferenciaCount: 0,
        };
      }
      const h = (t.duracionMin || 0) / 60;
      statsPorUsuario[u].horasTotal += h;
      statsPorUsuario[u].montoTotal += t.monto || Math.round(h * (t.tarifa || 0));
      if (t.cliente) statsPorUsuario[u].clientesSet.add(t.cliente);
    });

    // Convertir a lista y calcular métricas derivadas y score
    const lista: CourierRankingItem[] = Object.entries(statsPorUsuario).map(([usuario, st]) => {
      const entregas = st.entregasCount;
      const promedioMin = entregas > 0 ? Math.round(st.duracionTotalMin / entregas) : 0;
      const horas = Number(st.horasTotal.toFixed(1));
      const entregasPorHora = horas > 0 ? Number((entregas / horas).toFixed(1)) : 0;
      const monto = Math.round(st.montoTotal);

      // Algoritmo de Score Combinado (0 a 100):
      // - 60% peso: Volumen de entregas exitosas (relativo a un estándar de 20 entregas por jornada/semana)
      // - 25% peso: Velocidad de entrega (bonificación si el promedio es menor a 30 minutos)
      // - 15% peso: Ritmo operativo (entregas por hora trabajada)
      let scoreCalculado = 0;
      if (entregas > 0) {
        const puntosVolumen = Math.min(60, entregas * 3.5);
        let puntosVelocidad = 0;
        if (promedioMin > 0) {
          if (promedioMin <= 20) puntosVelocidad = 25;
          else if (promedioMin <= 30) puntosVelocidad = 20;
          else if (promedioMin <= 40) puntosVelocidad = 14;
          else if (promedioMin <= 50) puntosVelocidad = 8;
          else puntosVelocidad = 4;
        }
        const puntosRitmo = Math.min(15, entregasPorHora * 5);
        scoreCalculado = Math.min(100, Math.round(puntosVolumen + puntosVelocidad + puntosRitmo));
      }

      return {
        posicion: 0,
        usuario,
        nombre: st.nombre,
        entregas,
        promedioMin,
        horas,
        entregasPorHora,
        monto,
        score: scoreCalculado,
        clientesDistintos: st.clientesSet.size,
        metodosPago: {
          efectivo: st.efectivoCount,
          datafono: st.datafonoCount,
          transferencia: st.transferenciaCount,
        },
        tendencia: scoreCalculado >= 70 ? "subiendo" : scoreCalculado >= 40 ? "estable" : "bajando",
      };
    });

    // Ordenar según el criterio seleccionado
    lista.sort((a, b) => {
      if (criterioOrden === "score") {
        if (b.score !== a.score) return b.score - a.score;
        if (b.entregas !== a.entregas) return b.entregas - a.entregas;
        if (a.promedioMin > 0 && b.promedioMin > 0) return a.promedioMin - b.promedioMin;
        return b.horas - a.horas;
      }
      if (criterioOrden === "entregas") {
        if (b.entregas !== a.entregas) return b.entregas - a.entregas;
        if (a.promedioMin > 0 && b.promedioMin > 0) return a.promedioMin - b.promedioMin;
        return b.score - a.score;
      }
      if (criterioOrden === "velocidad") {
        // Los que tengan entregas > 0 y menor tiempo promedio van primero
        const aVal = a.entregas > 0 && a.promedioMin > 0 ? a.promedioMin : 9999;
        const bVal = b.entregas > 0 && b.promedioMin > 0 ? b.promedioMin : 9999;
        if (aVal !== bVal) return aVal - bVal;
        return b.entregas - a.entregas;
      }
      if (criterioOrden === "ritmo") {
        if (b.entregasPorHora !== a.entregasPorHora) return b.entregasPorHora - a.entregasPorHora;
        return b.entregas - a.entregas;
      }
      return b.score - a.score;
    });

    // Asignar posiciones consecutivas (1, 2, 3...)
    lista.forEach((item, idx) => {
      item.posicion = idx + 1;
    });

    return lista;
  }, [metrics, criterioOrden, periodo]);

  // Filtrar por texto de búsqueda
  const rankingFiltrado = useMemo(() => {
    if (!busqueda.trim()) return rankingMensajeros;
    const term = busqueda.toLowerCase().trim();
    return rankingMensajeros.filter(
      (m) =>
        m.nombre.toLowerCase().includes(term) ||
        m.usuario.toLowerCase().includes(term)
    );
  }, [rankingMensajeros, busqueda]);

  // Top 3 para el podio
  const top1 = rankingMensajeros[0] || null;
  const top2 = rankingMensajeros[1] || null;
  const top3 = rankingMensajeros[2] || null;

  // Estadísticas globales del podio
  const liderEntregas = useMemo(() => {
    if (!rankingMensajeros.length) return null;
    return [...rankingMensajeros].sort((a, b) => b.entregas - a.entregas)[0];
  }, [rankingMensajeros]);

  const mensajeroMasRapido = useMemo(() => {
    const conEntregas = rankingMensajeros.filter((m) => m.entregas > 0 && m.promedioMin > 0);
    if (!conEntregas.length) return null;
    return [...conEntregas].sort((a, b) => a.promedioMin - b.promedioMin)[0];
  }, [rankingMensajeros]);

  const promedioEquipoEntregas = useMemo(() => {
    if (!rankingMensajeros.length) return 0;
    const totalEnt = rankingMensajeros.reduce((sum, m) => sum + m.entregas, 0);
    return Number((totalEnt / rankingMensajeros.length).toFixed(1));
  }, [rankingMensajeros]);

  const promedioEquipoTiempo = useMemo(() => {
    const conEntregas = rankingMensajeros.filter((m) => m.entregas > 0 && m.promedioMin > 0);
    if (!conEntregas.length) return 0;
    const sumaMin = conEntregas.reduce((sum, m) => sum + m.promedioMin, 0);
    return Math.round(sumaMin / conEntregas.length);
  }, [rankingMensajeros]);

  // Exportar ranking a CSV
  function exportarRankingCSV() {
    if (!rankingMensajeros.length) return;

    const filas = [
      ["Posición", "Usuario", "Nombre Completo", "Entregas Exitosas", "Tiempo Promedio (min)", "Horas Turno", "Ritmo (ped/h)", "Liquidación COP", "Score Rendimiento", "Período"],
      ...rankingMensajeros.map((m) => [
        m.posicion,
        `@${m.usuario}`,
        `"${m.nombre.replace(/"/g, '""')}"`,
        m.entregas,
        m.promedioMin,
        m.horas,
        m.entregasPorHora,
        m.monto,
        m.score,
        periodo.toUpperCase(),
      ]),
    ];

    const csvContent = "\uFEFF" + filas.map((r) => r.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `top-couriers-agilk-${periodo}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (cargando) {
    return (
      <div className="w-full py-12 flex flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-slate-200">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500">
          Calculando clasificación del Top Mensajeros…
        </span>
      </div>
    );
  }

  return (
    <div
      id="top-couriers-ranking-section"
      className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 flex flex-col gap-5"
    >
      {/* Encabezado del Ranking */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-sm">
            <Trophy size={20} className="drop-shadow-xs" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 m-0 flex items-center gap-1.5 font-['Space_Grotesk']">
                Top Couriers · Ranking de Mensajeros
              </h3>
              <span className="px-2 py-0.5 text-[10.5px] font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                Líderes Operativos
              </span>
            </div>
            <p className="text-xs text-slate-500 m-0 mt-0.5">
              Clasificación basada en entregas completadas, tiempo promedio de despacho y ritmo operativo.
            </p>
          </div>
        </div>

        {/* Acciones superiores */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            id="btn-exportar-top-couriers-csv"
            onClick={exportarRankingCSV}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Exportar ranking actual a archivo CSV para Excel"
          >
            <Download size={13} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Barra de KPIs Resumen del Equipo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Líder de Entregas */}
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500 text-white shrink-0">
            <Package size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-amber-900 uppercase block tracking-wider">
              Líder en Entregas
            </span>
            <span className="text-sm font-bold text-slate-900 truncate block">
              {liderEntregas ? liderEntregas.nombre : "Sin registros"}
            </span>
            <span className="text-xs font-black text-amber-700 font-['Space_Grotesk']">
              {liderEntregas ? `${liderEntregas.entregas} pedidos` : "0 pedidos"}
            </span>
          </div>
        </div>

        {/* Más Veloz */}
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-600 text-white shrink-0">
            <Zap size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-emerald-900 uppercase block tracking-wider">
              Mensajero Más Veloz
            </span>
            <span className="text-sm font-bold text-slate-900 truncate block">
              {mensajeroMasRapido ? mensajeroMasRapido.nombre : "Sin registros"}
            </span>
            <span className="text-xs font-black text-emerald-700 font-['Space_Grotesk']">
              {mensajeroMasRapido ? `⚡ ${mensajeroMasRapido.promedioMin} min/entrega` : "-"}
            </span>
          </div>
        </div>

        {/* Promedio Entregas Equipo */}
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-600 text-white shrink-0">
            <TrendingUp size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-blue-900 uppercase block tracking-wider">
              Promedio del Equipo
            </span>
            <span className="text-sm font-bold text-slate-900 block font-['Space_Grotesk']">
              {promedioEquipoEntregas} entregas
            </span>
            <span className="text-[11px] text-blue-700">Por mensajero</span>
          </div>
        </div>

        {/* Promedio Minutos Equipo */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-slate-700 text-white shrink-0">
            <Timer size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-600 uppercase block tracking-wider">
              Tiempo Medio Equipo
            </span>
            <span className="text-sm font-bold text-slate-900 block font-['Space_Grotesk']">
              {promedioEquipoTiempo > 0 ? `${promedioEquipoTiempo} min` : "-"}
            </span>
            <span className="text-[11px] text-slate-500">Benchmark general</span>
          </div>
        </div>
      </div>

      {/* Barra de Filtros y Orden */}
      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Selector de Criterio de Orden */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-700 flex items-center gap-1 mr-1">
            <ArrowUpDown size={13} className="text-[#123E8F]" />
            Ordenar por:
          </span>
          {[
            { id: "score", label: "🔥 Score Global", tip: "Balance entre entregas y velocidad" },
            { id: "entregas", label: "📦 Más Entregas", tip: "Volumen total de pedidos entregados" },
            { id: "velocidad", label: "⚡ Menor Tiempo", tip: "Tiempo promedio por entrega más veloz" },
            { id: "ritmo", label: "⏱️ Ritmo (ped/h)", tip: "Entregas por hora de turno" },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              id={`btn-criterio-${c.id}`}
              onClick={() => setCriterioOrden(c.id as any)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                criterioOrden === c.id
                  ? "bg-[#123E8F] text-white shadow-xs"
                  : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
              }`}
              title={c.tip}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Período de Tiempo y Búsqueda */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Períodos */}
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
            {[
              { id: "todo", label: "Todo" },
              { id: "mes", label: "Mes" },
              { id: "semana", label: "Semana" },
              { id: "hoy", label: "Hoy" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                id={`btn-periodo-top-${p.id}`}
                onClick={() => setPeriodo(p.id as any)}
                className={`px-2 py-0.5 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                  periodo === p.id
                    ? "bg-slate-800 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Campo de búsqueda */}
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              id="input-buscar-top-courier"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar mensajero…"
              className="pl-7 pr-2.5 py-1 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-36 sm:w-44"
            />
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* PODIUM TOP 3 (1er, 2do y 3er LUGAR)                      */}
      {/* ======================================================== */}
      {rankingMensajeros.length > 0 && !busqueda && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
              <Medal size={14} className="text-amber-500" />
              Podio de Honor · Top 3
            </span>
            <span className="text-[11px] text-slate-400">
              Evaluado según {criterioOrden === "score" ? "Score General" : criterioOrden === "entregas" ? "Total de Entregas" : criterioOrden === "velocidad" ? "Menor Tiempo Promedio" : "Ritmo por Hora"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* 2do Lugar (Plata) */}
            {top2 && (
              <div
                id={`podium-card-top2-${top2.usuario}`}
                className="order-2 md:order-1 p-4 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100 border-2 border-slate-300 relative flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="absolute -top-3 left-4 px-2.5 py-0.5 rounded-full bg-slate-300 text-slate-800 text-[10px] font-black tracking-wider uppercase border border-slate-400 flex items-center gap-1 shadow-2xs">
                  <span>🥈 2° Lugar</span>
                </div>

                <div className="pt-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 m-0 truncate">
                        {top2.nombre}
                      </h4>
                      <span className="text-xs text-slate-500">@{top2.usuario}</span>
                    </div>
                    <div className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 shrink-0 font-['Space_Grotesk']">
                      {top2.score} pts
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-white border border-slate-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Entregas</span>
                      <span className="text-xs font-bold text-slate-900 font-['Space_Grotesk']">
                        {top2.entregas}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Tiempo</span>
                      <span className="text-xs font-bold text-blue-700 font-['Space_Grotesk']">
                        {top2.promedioMin > 0 ? `${top2.promedioMin}m` : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Ritmo</span>
                      <span className="text-xs font-bold text-emerald-700 font-['Space_Grotesk']">
                        {top2.entregasPorHora} p/h
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px]">
                    {top2.horas.toFixed(1)}h · {moneda(top2.monto)}
                  </span>
                  {onAbrirReporteMensajero && (
                    <button
                      type="button"
                      onClick={() => onAbrirReporteMensajero(top2.usuario)}
                      className="text-[11px] font-bold text-[#123E8F] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      Reporte PDF
                      <ChevronRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 1er Lugar (Oro / Campeón) */}
            {top1 && (
              <div
                id={`podium-card-top1-${top1.usuario}`}
                className="order-1 md:order-2 p-4 rounded-2xl bg-gradient-to-b from-amber-50/90 to-amber-100/80 border-2 border-amber-400 relative flex flex-col justify-between shadow-md hover:shadow-lg transition-shadow md:-translate-y-1"
              >
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-black tracking-wider uppercase border border-amber-600 flex items-center gap-1 shadow-xs">
                  <Trophy size={12} />
                  <span>🥇 1° Campeón</span>
                </div>

                <div className="pt-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-base font-extrabold text-amber-950 m-0 truncate">
                        {top1.nombre}
                      </h4>
                      <span className="text-xs font-semibold text-amber-800">@{top1.usuario}</span>
                    </div>
                    <div className="px-2.5 py-1 rounded-xl bg-amber-500 text-white text-xs font-black shrink-0 font-['Space_Grotesk'] shadow-2xs">
                      {top1.score} pts
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 p-2.5 rounded-xl bg-white border border-amber-300 text-center shadow-2xs">
                    <div>
                      <span className="text-[10px] font-bold text-amber-900 block">Entregas</span>
                      <span className="text-sm font-black text-amber-700 font-['Space_Grotesk']">
                        {top1.entregas}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-amber-900 block">Tiempo Medio</span>
                      <span className="text-sm font-black text-emerald-700 font-['Space_Grotesk']">
                        {top1.promedioMin > 0 ? `⚡ ${top1.promedioMin}m` : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-amber-900 block">Ritmo</span>
                      <span className="text-sm font-black text-[#123E8F] font-['Space_Grotesk']">
                        {top1.entregasPorHora} p/h
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-amber-300/80 flex items-center justify-between text-xs">
                  <span className="text-amber-900 font-semibold text-[11px]">
                    {top1.horas.toFixed(1)}h · {moneda(top1.monto)}
                  </span>
                  {onAbrirReporteMensajero && (
                    <button
                      type="button"
                      onClick={() => onAbrirReporteMensajero(top1.usuario)}
                      className="px-2 py-0.5 rounded-md bg-[#123E8F] text-white text-[11px] font-bold hover:bg-[#0A2861] transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                    >
                      <FileText size={11} />
                      <span>Reporte PDF</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3er Lugar (Bronce) */}
            {top3 && (
              <div
                id={`podium-card-top3-${top3.usuario}`}
                className="order-3 p-4 rounded-2xl bg-gradient-to-b from-orange-50/60 to-orange-100/50 border-2 border-amber-300 relative flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="absolute -top-3 left-4 px-2.5 py-0.5 rounded-full bg-amber-700 text-white text-[10px] font-black tracking-wider uppercase border border-amber-800 flex items-center gap-1 shadow-2xs">
                  <span>🥉 3° Lugar</span>
                </div>

                <div className="pt-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 m-0 truncate">
                        {top3.nombre}
                      </h4>
                      <span className="text-xs text-slate-500">@{top3.usuario}</span>
                    </div>
                    <div className="px-2 py-0.5 rounded-lg bg-white border border-orange-200 text-xs font-bold text-slate-700 shrink-0 font-['Space_Grotesk']">
                      {top3.score} pts
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-white border border-orange-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Entregas</span>
                      <span className="text-xs font-bold text-slate-900 font-['Space_Grotesk']">
                        {top3.entregas}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Tiempo</span>
                      <span className="text-xs font-bold text-blue-700 font-['Space_Grotesk']">
                        {top3.promedioMin > 0 ? `${top3.promedioMin}m` : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Ritmo</span>
                      <span className="text-xs font-bold text-emerald-700 font-['Space_Grotesk']">
                        {top3.entregasPorHora} p/h
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-orange-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px]">
                    {top3.horas.toFixed(1)}h · {moneda(top3.monto)}
                  </span>
                  {onAbrirReporteMensajero && (
                    <button
                      type="button"
                      onClick={() => onAbrirReporteMensajero(top3.usuario)}
                      className="text-[11px] font-bold text-[#123E8F] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      Reporte PDF
                      <ChevronRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TABLA COMPLETA DE CLASIFICACIÓN / TOP COURIERS           */}
      {/* ======================================================== */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <Award size={14} className="text-[#123E8F]" />
            Tabla General de Clasificación ({rankingFiltrado.length} mensajeros)
          </span>
          <span className="text-[11px] text-slate-500">
            {busqueda ? `Filtrando por "${busqueda}"` : "Listado completo ordenado"}
          </span>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#123E8F] text-white">
                <tr>
                  <th className="py-2.5 px-3 font-semibold text-center w-12"># Rank</th>
                  <th className="py-2.5 px-3 font-semibold">Mensajero</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Entregas Exitosas</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Tiempo Promedio</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Ritmo Operativo</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Horas de Turno</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Score Global</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Liquidación</th>
                  <th className="py-2.5 px-3 font-semibold text-center w-28">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rankingFiltrado.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-slate-400 font-medium">
                      No se encontraron mensajeros con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  rankingFiltrado.map((m) => {
                    const maxEntregas = liderEntregas?.entregas || 1;
                    const pctEntregas = Math.round((m.entregas / maxEntregas) * 100);
                    const esPodio = m.posicion <= 3;
                    const esRapido = m.promedioMin > 0 && m.promedioMin <= (promedioEquipoTiempo || 30);

                    return (
                      <tr
                        key={m.usuario}
                        id={`ranking-row-${m.usuario}`}
                        className={`transition-colors hover:bg-blue-50/40 ${
                          m.posicion === 1
                            ? "bg-amber-50/40 font-medium"
                            : m.posicion % 2 === 0
                            ? "bg-slate-50/60"
                            : "bg-white"
                        }`}
                      >
                        {/* Posición Rank */}
                        <td className="py-2.5 px-3 text-center">
                          {m.posicion === 1 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-white font-black text-xs shadow-2xs">
                              1
                            </span>
                          ) : m.posicion === 2 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-slate-800 font-black text-xs shadow-2xs">
                              2
                            </span>
                          ) : m.posicion === 3 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700 text-white font-black text-xs shadow-2xs">
                              3
                            </span>
                          ) : (
                            <span className="text-slate-500 font-bold font-mono text-xs">
                              #{m.posicion}
                            </span>
                          )}
                        </td>

                        {/* Nombre del Mensajero */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                              {m.nombre.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate">
                                {m.nombre}
                              </span>
                              <span className="text-[11px] text-slate-500 font-medium block">
                                @{m.usuario} {m.clientesDistintos > 0 ? `· ${m.clientesDistintos} puntos` : ""}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Entregas Exitosas con barra visual */}
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-black text-slate-900 font-['Space_Grotesk'] text-sm">
                              {m.entregas} pedidos
                            </span>
                            <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                              <div
                                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full"
                                style={{ width: `${pctEntregas}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Tiempo Promedio */}
                        <td className="py-2.5 px-3 text-center">
                          {m.promedioMin > 0 ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                                m.promedioMin <= 20
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                  : m.promedioMin <= 35
                                  ? "bg-blue-100 text-blue-800 border border-blue-200"
                                  : "bg-slate-100 text-slate-700 border border-slate-200"
                              }`}
                            >
                              <Clock size={11} />
                              <span>{m.promedioMin} min</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">-</span>
                          )}
                        </td>

                        {/* Ritmo Operativo */}
                        <td className="py-2.5 px-3 text-center">
                          <span className="font-bold text-emerald-700 font-['Space_Grotesk'] text-xs">
                            {m.entregasPorHora > 0 ? `${m.entregasPorHora} ped/h` : "-"}
                          </span>
                        </td>

                        {/* Horas de Turno */}
                        <td className="py-2.5 px-3 text-center text-slate-600 font-semibold">
                          {m.horas.toFixed(1)} h
                        </td>

                        {/* Score Global */}
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 font-black text-slate-800 font-['Space_Grotesk']">
                            {m.score >= 80 ? "🔥" : m.score >= 50 ? "⚡" : "✨"}
                            <span>{m.score}</span>
                          </div>
                        </td>

                        {/* Liquidación */}
                        <td className="py-2.5 px-3 text-right font-bold text-slate-800 font-['Space_Grotesk']">
                          {moneda(m.monto)}
                        </td>

                        {/* Acciones */}
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {onAbrirReporteMensajero && (
                              <button
                                type="button"
                                id={`btn-ranking-pdf-${m.usuario}`}
                                onClick={() => onAbrirReporteMensajero(m.usuario)}
                                className="p-1.5 rounded-lg text-[#123E8F] bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                                title="Generar reporte PDF de liquidación"
                              >
                                <FileText size={14} />
                              </button>
                            )}
                            {onVerCalendarioMensajero && (
                              <button
                                type="button"
                                id={`btn-ranking-cal-${m.usuario}`}
                                onClick={() => onVerCalendarioMensajero(m.usuario)}
                                className="p-1.5 rounded-lg text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                                title="Ver entregas en el calendario"
                              >
                                <Calendar size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
