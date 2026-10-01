import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  Download,
  Calendar,
  Users,
  Building2,
  Clock,
  CheckCircle2,
  X,
  ChevronDown,
  Printer,
  Sparkles,
  AlertCircle,
  Package,
  DollarSign,
  Check,
  Percent,
} from "lucide-react";
import { UserProfile, Cliente, TurnoRegistro, EntregaRegistro } from "../types";
import { TOKENS, moneda } from "./Common";
import {
  leerPerfil,
  leerLista,
  leerClientes,
  guardarClientes,
} from "../services/storage";
import {
  DatosReporteMensajero,
  ClienteResumenReporte,
  descargarReportePDF,
  generarDocumentoPDF,
} from "../services/pdfReport";

interface MensajeroOption {
  usuario: string;
  nombres?: string;
  apellidos?: string;
  cedula?: string;
  telefono?: string;
}

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  mensajeros?: MensajeroOption[];
  mensajeroInicial?: string;
  clientes?: Record<string, Cliente>;
  fechaInicioInicial?: string;
  fechaFinInicial?: string;
  onSeleccionarMensajero?: (usuario: string) => void;
}

/**
 * Busca la tarifa horaria de un cliente de forma tolerante (exacta o insensible a mayúsculas/espacios),
 * dando prioridad a las tarifas editadas manualmente por el administrador en la sesión actual.
 */
function resolverTarifa(
  diccionario: Record<string, Cliente | any>,
  tarifasManuales: Record<string, number>,
  nombreCliente: string
): number {
  if (!nombreCliente) return 0;

  // 1. Prioridad: tarifa editada manualmente en la sesión
  if (tarifasManuales && typeof tarifasManuales[nombreCliente] === "number" && tarifasManuales[nombreCliente] > 0) {
    return tarifasManuales[nombreCliente];
  }
  const normalizado = nombreCliente.trim().toLowerCase();
  for (const [k, v] of Object.entries(tarifasManuales || {})) {
    if (k.trim().toLowerCase() === normalizado && typeof v === "number" && v > 0) {
      return v;
    }
  }

  function parsearNumero(v: any): number {
    if (typeof v === "number" && !isNaN(v) && v > 0) return v;
    if (typeof v === "string") {
      const limpio = Number(v.replace(/[^0-9.]/g, ""));
      if (!isNaN(limpio) && limpio > 0) return limpio;
    }
    return 0;
  }

  // 2. Coincidencia directa en diccionario de clientes
  const directo = diccionario[nombreCliente];
  if (directo) {
    if (typeof directo === "number" || typeof directo === "string") {
      const p = parsearNumero(directo);
      if (p > 0) return p;
    }
    const val =
      parsearNumero(directo.tarifaHora) ||
      parsearNumero(directo.tarifa) ||
      parsearNumero(directo.valorHora) ||
      parsearNumero(directo.precioHora);
    if (val > 0) return val;
  }

  // 3. Coincidencia insensible a mayúsculas o espacios
  for (const [k, v] of Object.entries(diccionario || {})) {
    if (k.trim().toLowerCase() === normalizado) {
      if (typeof v === "number" || typeof v === "string") {
        const p = parsearNumero(v);
        if (p > 0) return p;
      }
      const val =
        parsearNumero((v as any)?.tarifaHora) ||
        parsearNumero((v as any)?.tarifa) ||
        parsearNumero((v as any)?.valorHora) ||
        parsearNumero((v as any)?.precioHora);
      if (val > 0) return val;
    }
  }

  return 0;
}

export const ModalReportePDF: React.FC<Props> = ({
  abierto,
  onCerrar,
  mensajeros = [],
  mensajeroInicial,
  clientes = {},
  fechaInicioInicial,
  fechaFinInicial,
  onSeleccionarMensajero,
}) => {
  const [listaMensajeros, setListaMensajeros] = useState<MensajeroOption[]>(mensajeros);
  const [diccionarioClientes, setDiccionarioClientes] = useState<Record<string, Cliente>>(clientes);
  const [tarifasEditadas, setTarifasEditadas] = useState<Record<string, number>>({});
  const [mensajeTarifaGuardada, setMensajeTarifaGuardada] = useState<string | null>(null);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<string>(
    mensajeroInicial || (mensajeros[0]?.usuario ?? "")
  );
  const [fechaInicio, setFechaInicio] = useState<string>(fechaInicioInicial || "");
  const [fechaFin, setFechaFin] = useState<string>(fechaFinInicial || "");
  const [cargando, setCargando] = useState<boolean>(false);
  const [descargando, setDescargando] = useState<boolean>(false);
  const [datosReporte, setDatosReporte] = useState<DatosReporteMensajero | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  // Sincronizar catálogo de mensajeros y clientes desde Firebase / localStorage para garantizar que nunca esté vacío
  useEffect(() => {
    if (!abierto) return;

    let activo = true;

    async function cargarCatalogosCompletos() {
      try {
        const [usuariosKeys, clientesObj] = await Promise.all([
          leerLista<string>("agilk-mensajeros"),
          leerClientes(),
        ]);
        if (!activo) return;

        if (clientesObj && Object.keys(clientesObj).length > 0) {
          setDiccionarioClientes((prev) => ({ ...clientesObj, ...prev }));
        }

        if (usuariosKeys && usuariosKeys.length > 0) {
          const perfiles = await Promise.all(
            usuariosKeys.map(async (u) => {
              const p = await leerPerfil(u);
              return {
                usuario: u,
                nombres: p?.nombres,
                apellidos: p?.apellidos,
                cedula: p?.cedula,
                telefono: p?.telefono,
              };
            })
          );
          if (activo) {
            setListaMensajeros((prev) => {
              // Combinar asegurando que no se dupliquen
              const map = new Map<string, MensajeroOption>();
              prev.forEach((m) => map.set(m.usuario, m));
              perfiles.forEach((m) => map.set(m.usuario, m));
              return Array.from(map.values());
            });

            // Si aún no hay usuario seleccionado, elegir el inicial o el primero
            setUsuarioSeleccionado((cur) => cur || mensajeroInicial || perfiles[0]?.usuario || "");
          }
        }
      } catch (err) {
        console.warn("Aviso al sincronizar catálogos para reporte PDF:", err);
      }
    }

    cargarCatalogosCompletos();

    return () => {
      activo = false;
    };
  }, [abierto]);

  // Actualizar lista local si la prop mensajeros cambia
  useEffect(() => {
    if (mensajeros && mensajeros.length > 0) {
      setListaMensajeros((prev) => {
        const map = new Map<string, MensajeroOption>();
        prev.forEach((m) => map.set(m.usuario, m));
        mensajeros.forEach((m) => map.set(m.usuario, m));
        return Array.from(map.values());
      });
    }
  }, [mensajeros]);

  // Actualizar clientes locales si la prop cambia
  useEffect(() => {
    if (clientes && Object.keys(clientes).length > 0) {
      setDiccionarioClientes((prev) => ({ ...prev, ...clientes }));
    }
  }, [clientes]);

  // Sincronizar selección inicial SÓLO cuando el modal pasa de cerrado a abierto o cambia el mensajero inicial
  const prevAbiertoRef = React.useRef(abierto);
  useEffect(() => {
    const acabaDeAbrir = abierto && !prevAbiertoRef.current;
    prevAbiertoRef.current = abierto;

    if (acabaDeAbrir || (abierto && mensajeroInicial && mensajeroInicial !== usuarioSeleccionado)) {
      const inicial = mensajeroInicial || listaMensajeros[0]?.usuario || mensajeros[0]?.usuario || "";
      if (inicial) {
        setUsuarioSeleccionado(inicial);
      }
      if (fechaInicioInicial !== undefined) setFechaInicio(fechaInicioInicial);
      if (fechaFinInicial !== undefined) setFechaFin(fechaFinInicial);
    }
  }, [abierto, mensajeroInicial, fechaInicioInicial, fechaFinInicial]);

  // Modificar o asignar tarifa a un cliente en tiempo real y persistirla
  async function handleCambiarTarifaCliente(nombreCliente: string, nuevaTarifa: number) {
    const tarifaValida = Math.max(0, nuevaTarifa);
    setTarifasEditadas((prev) => ({
      ...prev,
      [nombreCliente]: tarifaValida,
    }));

    if (tarifaValida > 0) {
      try {
        const clientesActuales = await leerClientes();
        const clienteExistente = clientesActuales[nombreCliente] || {};
        clientesActuales[nombreCliente] = {
          ...clienteExistente,
          tarifaHora: tarifaValida,
        };
        await guardarClientes(clientesActuales);
        setDiccionarioClientes((prev) => ({
          ...prev,
          [nombreCliente]: {
            ...prev[nombreCliente],
            tarifaHora: tarifaValida,
          },
        }));
        setMensajeTarifaGuardada(`Tarifa de ${nombreCliente} actualizada a ${moneda(tarifaValida)}/h`);
        setTimeout(() => setMensajeTarifaGuardada(null), 4000);
      } catch (err) {
        console.warn("Aviso al auto-guardar tarifa de cliente:", err);
      }
    }
  }

  // Cargar datos cuando cambia el mensajero seleccionado, las fechas o las tarifas editadas
  useEffect(() => {
    if (!abierto || !usuarioSeleccionado) return;

    let cancelado = false;

    async function cargarDatosMensajero() {
      setCargando(true);
      setErrorCarga(null);

      try {
        const [perfil, turnosRaw, entregasRaw, clientesFrescos] = await Promise.all([
          leerPerfil(usuarioSeleccionado),
          leerLista<TurnoRegistro>(`agilk-turnos:${usuarioSeleccionado}`),
          leerLista<EntregaRegistro>(`agilk-entregas:${usuarioSeleccionado}`),
          leerClientes(),
        ]);

        if (cancelado) return;

        // Diccionario consolidado de clientes con tarifas
        const dictClientes: Record<string, Cliente> = {
          ...(clientesFrescos || {}),
          ...(clientes || {}),
          ...diccionarioClientes,
        };

        // Filtrar turnos por fecha si aplica
        let turnosFiltrados = turnosRaw || [];
        if (fechaInicio) {
          const tInicio = new Date(`${fechaInicio}T00:00:00`).getTime();
          turnosFiltrados = turnosFiltrados.filter((t) => {
            const ts = t.inicio || (t as any).inicioTs || (t.fecha ? new Date(`${t.fecha}T12:00:00`).getTime() : 0) || t.fin || 0;
            return ts >= tInicio;
          });
        }
        if (fechaFin) {
          const tFin = new Date(`${fechaFin}T23:59:59.999`).getTime();
          turnosFiltrados = turnosFiltrados.filter((t) => {
            const ts = t.inicio || (t as any).inicioTs || (t.fecha ? new Date(`${t.fecha}T12:00:00`).getTime() : 0) || t.fin || 0;
            return ts <= tFin;
          });
        }

        // Ordenar cronológicamente descendente
        turnosFiltrados.sort((a, b) => {
          const tsA = a.inicio || (a as any).inicioTs || (a.fecha ? new Date(`${a.fecha}T12:00:00`).getTime() : 0) || 0;
          const tsB = b.inicio || (b as any).inicioTs || (b.fecha ? new Date(`${b.fecha}T12:00:00`).getTime() : 0) || 0;
          return tsB - tsA;
        });

        // Filtrar entregas por fecha si aplica
        let entregasFiltradas = entregasRaw || [];
        if (fechaInicio || fechaFin) {
          entregasFiltradas = entregasFiltradas.filter((e) => {
            if (!e.fecha) return true;
            const fechaE = e.fecha.slice(0, 10);
            if (fechaInicio && fechaE < fechaInicio) return false;
            if (fechaFin && fechaE > fechaFin) return false;
            return true;
          });
        }

        // Agrupación por cliente
        const mapaClientes: Record<string, ClienteResumenReporte> = {};

        let totalHoras = 0;
        let totalMonto = 0;

        // Procesar turnos detallados
        const turnosDetallados = turnosFiltrados.map((t) => {
          const tInicio = t.inicio || (t as any).inicioTs || (t.fecha ? new Date(`${t.fecha}T08:00:00`).getTime() : Date.now());
          const tFin = t.fin || (t as any).finTs || tInicio;
          const dInicio = new Date(tInicio);
          const dFin = new Date(tFin);
          const fechaStr = t.fecha || dInicio.toISOString().split("T")[0];
          const inicioHora = dInicio.toLocaleTimeString("es-CO", {
            hour: "2-digit",
            minute: "2-digit",
          });
          const finHora = dFin.toLocaleTimeString("es-CO", {
            hour: "2-digit",
            minute: "2-digit",
          });

          const duracionMin = t.duracionMin || Math.max(1, Math.round((tFin - tInicio) / 60000));
          const horas = duracionMin / 60;
          const clienteNombre = (t.cliente || "Directo").trim();
          const tarifa = resolverTarifa(dictClientes, tarifasEditadas, clienteNombre);
          const subtotal = Math.round(horas * tarifa);

          totalHoras += horas;
          totalMonto += subtotal;

          if (!mapaClientes[clienteNombre]) {
            mapaClientes[clienteNombre] = {
              cliente: clienteNombre,
              direccion: dictClientes[clienteNombre]?.direccion,
              tarifa,
              horas: 0,
              monto: 0,
              turnosCount: 0,
              pedidosEntregados: 0,
            };
          }
          mapaClientes[clienteNombre].horas += horas;
          mapaClientes[clienteNombre].monto += subtotal;
          mapaClientes[clienteNombre].turnosCount += 1;
          mapaClientes[clienteNombre].tarifa = tarifa;

          return {
            fecha: fechaStr,
            cliente: clienteNombre,
            inicioHora,
            finHora,
            duracionMin,
            horas,
            tarifa,
            subtotal,
          };
        });

        // Entregas detalladas
        const entregasDetalladas = entregasFiltradas.map((e) => ({
          fecha: e.fecha ? e.fecha.slice(0, 10) : "-",
          cliente: (e.cliente || "Directo").trim(),
          destino: e.destino || "-",
          metodoPago: e.metodoPago || "N/A",
          duracionMin: e.duracionMin || 0,
        }));

        // Contabilizar pedidos entregados por cada punto / cliente
        const entregasCountPorCliente: Record<string, number> = {};
        entregasDetalladas.forEach((e) => {
          const cliKey = (e.cliente || "Directo").trim();
          entregasCountPorCliente[cliKey] = (entregasCountPorCliente[cliKey] || 0) + 1;
        });

        // Asignar pedidosEntregados al mapa de clientes
        Object.keys(mapaClientes).forEach((cliKey) => {
          mapaClientes[cliKey].pedidosEntregados = entregasCountPorCliente[cliKey] || 0;
          if (!mapaClientes[cliKey].direccion) {
            mapaClientes[cliKey].direccion = dictClientes[cliKey]?.direccion;
          }
        });

        // Si hubo entregas en un punto donde no se registraron turnos formales
        Object.keys(entregasCountPorCliente).forEach((cliKey) => {
          if (!mapaClientes[cliKey]) {
            const tarifa = resolverTarifa(dictClientes, tarifasEditadas, cliKey);
            mapaClientes[cliKey] = {
              cliente: cliKey,
              direccion: dictClientes[cliKey]?.direccion,
              tarifa,
              horas: 0,
              monto: 0,
              turnosCount: 0,
              pedidosEntregados: entregasCountPorCliente[cliKey],
            };
          }
        });

        const totalEntregas = entregasDetalladas.length;
        const totalMinEntregas = entregasDetalladas.reduce(
          (sum, e) => sum + (e.duracionMin || 0),
          0
        );
        const promedioMinPorEntrega =
          totalEntregas > 0 ? Math.round(totalMinEntregas / totalEntregas) : 0;

        const infoReporte: DatosReporteMensajero = {
          usuario: usuarioSeleccionado,
          nombres: perfil?.nombres,
          apellidos: perfil?.apellidos,
          cedula: perfil?.cedula,
          telefono: perfil?.telefono,
          fechaInicio: fechaInicio || undefined,
          fechaFin: fechaFin || undefined,
          totalHoras,
          totalMonto,
          totalEntregas,
          promedioMinPorEntrega,
          clientes: Object.values(mapaClientes),
          turnos: turnosDetallados,
          entregas: entregasDetalladas,
        };

        setDatosReporte(infoReporte);
      } catch (err: any) {
        if (!cancelado) {
          setErrorCarga(err?.message || "Error al cargar información del mensajero");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarDatosMensajero();

    return () => {
      cancelado = true;
    };
  }, [abierto, usuarioSeleccionado, fechaInicio, fechaFin, diccionarioClientes, tarifasEditadas]);

  if (!abierto) return null;

  const mensajeroActual =
    listaMensajeros.find((m) => m.usuario === usuarioSeleccionado) ||
    mensajeros.find((m) => m.usuario === usuarioSeleccionado);
  const nombreDisplay = datosReporte?.nombres
    ? `${datosReporte.nombres} ${datosReporte.apellidos || ""}`.trim()
    : mensajeroActual?.nombres
    ? `${mensajeroActual.nombres} ${mensajeroActual.apellidos || ""}`.trim()
    : `@${usuarioSeleccionado}`;

  function handleDescargarPDF() {
    if (!datosReporte) return;
    setDescargando(true);
    try {
      descargarReportePDF(datosReporte);
    } catch (e) {
      console.error("Error al descargar PDF:", e);
    } finally {
      setTimeout(() => setDescargando(false), 800);
    }
  }

  function handleImprimir() {
    if (!datosReporte) return;
    try {
      const doc = generarDocumentoPDF(datosReporte);
      doc.autoPrint();
      const blobUrl = String(doc.output("bloburl"));
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = blobUrl;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          // Fallback if cross-origin print fails
          doc.save(`reporte-${datosReporte.usuario}.pdf`);
        }
      };
    } catch {
      handleDescargarPDF();
    }
  }

  return (
    <div
      id="modal-reporte-pdf-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="modal-reporte-pdf-container"
        className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-slate-200"
      >
        {/* Cabecera del modal */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#123E8F] text-white shadow-xs">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800 m-0">
                Generar Reporte de Rendimiento & Liquidación en PDF
              </h2>
              <p className="text-xs text-slate-500 m-0">
                Selecciona el mensajero, audita horas, ajusta tarifas y discrimina todos los domicilios
              </p>
            </div>
          </div>
          <button
            type="button"
            id="btn-cerrar-modal-reporte"
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Barra de Filtros y Configuración */}
        <div className="p-4 sm:p-5 bg-white border-b border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          {/* Selector de Mensajero */}
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Users size={13} className="text-[#123E8F]" />
              Mensajero a liquidar:
            </label>
            <div className="relative">
              <select
                id="select-reporte-mensajero"
                value={usuarioSeleccionado}
                onChange={(e) => {
                  const u = e.target.value;
                  setUsuarioSeleccionado(u);
                  onSeleccionarMensajero?.(u);
                }}
                className="w-full appearance-none px-3 py-2 pr-8 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white cursor-pointer"
              >
                {listaMensajeros.length === 0 ? (
                  <option value={usuarioSeleccionado || ""}>
                    {usuarioSeleccionado ? `@${usuarioSeleccionado}` : "Cargando mensajeros..."}
                  </option>
                ) : (
                  listaMensajeros.map((m) => {
                    const label = m.nombres
                      ? `${m.nombres} ${m.apellidos || ""} (@${m.usuario})`
                      : `@${m.usuario}`;
                    return (
                      <option key={m.usuario} value={m.usuario}>
                        {label}
                      </option>
                    );
                  })
                )}
                {usuarioSeleccionado &&
                  !listaMensajeros.some((m) => m.usuario === usuarioSeleccionado) && (
                    <option value={usuarioSeleccionado}>
                      @{usuarioSeleccionado}
                    </option>
                  )}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
            </div>
          </div>

          {/* Rango de fechas */}
          <div className="sm:col-span-7 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Fecha inicial (Desde):
                </label>
                <input
                  type="date"
                  id="reporte-fecha-inicio"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Fecha final (Hasta):
                </label>
                <input
                  type="date"
                  id="reporte-fecha-fin"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Accesos rápidos */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                id="btn-reporte-filtro-todo"
                onClick={() => {
                  setFechaInicio("");
                  setFechaFin("");
                }}
                className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-colors ${
                  !fechaInicio && !fechaFin
                    ? "bg-[#123E8F] text-white border-[#123E8F]"
                    : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200 cursor-pointer"
                }`}
              >
                Histórico completo
              </button>
              <button
                type="button"
                id="btn-reporte-filtro-hoy"
                onClick={() => {
                  const hoy = new Date().toISOString().split("T")[0];
                  setFechaInicio(hoy);
                  setFechaFin(hoy);
                }}
                className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                Hoy
              </button>
              <button
                type="button"
                id="btn-reporte-filtro-semana"
                onClick={() => {
                  const d = new Date();
                  const diaSemana = d.getDay();
                  const diffLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
                  const lunes = new Date(d);
                  lunes.setDate(d.getDate() + diffLunes);
                  setFechaInicio(lunes.toISOString().split("T")[0]);
                  setFechaFin(d.toISOString().split("T")[0]);
                }}
                className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                Esta semana
              </button>
              <button
                type="button"
                id="btn-reporte-filtro-mes"
                onClick={() => {
                  const d = new Date();
                  const inicioMes = new Date(d.getFullYear(), d.getMonth(), 1);
                  const finMes = new Date(d.getFullYear(), d.getMonth() + 1, 0);
                  setFechaInicio(inicioMes.toISOString().split("T")[0]);
                  setFechaFin(finMes.toISOString().split("T")[0]);
                }}
                className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                Este mes
              </button>
            </div>
          </div>
        </div>

        {/* Notificación de tarifa guardada */}
        {mensajeTarifaGuardada && (
          <div className="bg-emerald-50 text-emerald-800 text-xs px-4 py-2 border-b border-emerald-200 flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-600" />
            <span>{mensajeTarifaGuardada}</span>
          </div>
        )}

        {/* Vista previa en vivo del documento PDF */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100">
          {cargando && (
            <div className="py-16 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-medium">Cargando turnos y entregas del mensajero…</span>
            </div>
          )}

          {errorCarga && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle size={18} />
              <span>{errorCarga}</span>
            </div>
          )}

          {!cargando && !errorCarga && datosReporte && (
            <div
              id="reporte-pdf-preview-sheet"
              className="max-w-3xl mx-auto bg-white rounded-xl shadow-md border border-slate-200 p-6 sm:p-8 flex flex-col gap-6"
            >
              {/* Encabezado del documento */}
              <div className="bg-[#0A2861] text-white p-5 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-extrabold tracking-wider font-['Space_Grotesk'] text-white">
                      AGILK
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-200 font-semibold">
                      OFICIAL
                    </span>
                  </div>
                  <div className="text-xs text-blue-200 mt-1">
                    SISTEMA DE GESTIÓN LOGÍSTICA & MENSAJERÍA
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-sm font-bold text-white uppercase">
                    INFORME DE RENDIMIENTO & LIQUIDACIÓN
                  </div>
                  <div className="text-xs text-blue-200 mt-0.5">
                    Fecha de emisión: {new Date().toLocaleDateString("es-CO")}
                  </div>
                </div>
              </div>

              {/* Ficha del Mensajero */}
              <div className="p-4 rounded-xl bg-slate-50 border-l-4 border-[#123E8F] border-slate-200 flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 m-0">
                    {nombreDisplay}
                  </h3>
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <div>Usuario: <strong className="text-slate-700">@{datosReporte.usuario}</strong></div>
                    <div>Cédula: <strong className="text-slate-700">{datosReporte.cedula || "No registrada"}</strong></div>
                    <div>Teléfono: <strong className="text-slate-700">{datosReporte.telefono || "No registrado"}</strong></div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs font-semibold text-slate-500">Período Evaluado:</div>
                  <div className="text-xs font-bold text-[#123E8F] mt-0.5">
                    {datosReporte.fechaInicio && datosReporte.fechaFin
                      ? `${datosReporte.fechaInicio} al ${datosReporte.fechaFin}`
                      : datosReporte.fechaInicio
                      ? `Desde ${datosReporte.fechaInicio}`
                      : datosReporte.fechaFin
                      ? `Hasta ${datosReporte.fechaFin}`
                      : "Histórico completo"}
                  </div>
                  <div className="text-[11px] text-emerald-600 font-medium mt-1">
                    ✓ Registros digitales auditados
                  </div>
                </div>
              </div>

              {/* 4 Indicadores Clave en Cuadrícula */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50 border-2 border-emerald-300">
                  <span className="text-[11px] font-black text-emerald-800 uppercase block">
                    Cantidad a Pagar
                  </span>
                  <span className="text-xl font-black font-['Space_Grotesk'] text-emerald-700 mt-1 block">
                    {moneda(datosReporte.totalMonto)}
                  </span>
                  <span className="text-[10.5px] text-emerald-600 font-semibold">
                    Total Liquidación COP
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                  <span className="text-[11px] font-black text-blue-800 uppercase block">
                    Puntos Trabajados
                  </span>
                  <span className="text-xl font-bold font-['Space_Grotesk'] text-[#123E8F] mt-1 block">
                    {datosReporte.clientes.length} puntos
                  </span>
                  <span className="text-[10.5px] text-blue-600">
                    Sedes laboradas
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-[11px] font-black text-amber-800 uppercase block">
                    Pedidos Entregados
                  </span>
                  <span className="text-xl font-bold font-['Space_Grotesk'] text-amber-700 mt-1 block">
                    {datosReporte.totalEntregas} pedidos
                  </span>
                  <span className="text-[10.5px] text-amber-600">
                    Domicilios completados
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-black text-slate-700 uppercase block">
                    Horas Laboradas
                  </span>
                  <span className="text-xl font-bold font-['Space_Grotesk'] text-slate-800 mt-1 block">
                    {datosReporte.totalHoras.toFixed(1)} h
                  </span>
                  <span className="text-[10.5px] text-slate-500">
                    {datosReporte.turnos.length} turnos registrados
                  </span>
                </div>
              </div>

              {/* Barra interactiva para asignar tarifa rápida si algún punto está en $0 */}
              {datosReporte.clientes.some((c) => c.tarifa === 0) && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 text-xs text-amber-900 font-medium">
                    <AlertCircle size={16} className="text-amber-600 shrink-0" />
                    <span>
                      Hay puntos con tarifa en <strong>$0/h</strong>. Define la tarifa horaria para liquidar el dinero generado:
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-amber-800">Aplicar tarifa:</span>
                    {[5000, 6000, 7000, 8000, 10000].map((tar) => (
                      <button
                        key={tar}
                        type="button"
                        onClick={() => {
                          datosReporte.clientes.forEach((c) => {
                            if (c.tarifa === 0) {
                              handleCambiarTarifaCliente(c.cliente, tar);
                            }
                          });
                        }}
                        className="px-2 py-1 text-xs font-bold rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 transition-colors shadow-2xs cursor-pointer"
                      >
                        {moneda(tar)}/h
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tabla 1: Resumen por Puntos Trabajados & Liquidación con Tarifas Editables */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                    <Building2 size={14} className="text-[#123E8F]" />
                    1. Puntos en los que Trabajó, Pedidos Entregados y Cantidad a Pagar
                  </h4>
                  <span className="text-[11px] text-slate-500 italic">
                    Puedes ajustar la tarifa por hora de cada comercio directamente aquí
                  </span>
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#123E8F] text-white">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Punto / Sede / Comercio</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Pedidos Entregados</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Tarifa / Hora</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Horas</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Cantidad a Pagar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {datosReporte.clientes.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-slate-400">
                            No hay registros de puntos o turnos en este período.
                          </td>
                        </tr>
                      ) : (
                        datosReporte.clientes.map((c, i) => (
                          <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/70"}>
                            <td className="py-2.5 px-3 font-bold text-slate-800">
                              <div>{c.cliente}</div>
                              {c.direccion && <div className="text-[10px] text-slate-400 font-normal">{c.direccion}</div>}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-amber-700">
                              {c.pedidosEntregados || 0} pedidos
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <span className="text-slate-500 font-bold">$</span>
                                <input
                                  type="number"
                                  id={`input-tarifa-cliente-${i}`}
                                  value={
                                    tarifasEditadas[c.cliente] !== undefined
                                      ? (tarifasEditadas[c.cliente] === 0 ? "" : tarifasEditadas[c.cliente])
                                      : (c.tarifa === 0 ? "" : c.tarifa)
                                  }
                                  placeholder="0 (definir)"
                                  onChange={(e) => {
                                    const val = Number(e.target.value) || 0;
                                    handleCambiarTarifaCliente(c.cliente, val);
                                  }}
                                  className={`w-24 px-2 py-1 text-center font-bold text-xs rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                    c.tarifa === 0
                                      ? "bg-amber-50 border-amber-300 text-amber-900 placeholder:text-amber-500"
                                      : "bg-white border-slate-300 text-slate-800"
                                  }`}
                                  title="Escribe la tarifa por hora para liquidar a este mensajero"
                                />
                                <span className="text-[11px] text-slate-500 font-medium">/h</span>
                              </div>
                              {c.tarifa === 0 && (
                                <span className="text-[9.5px] text-amber-700 font-bold block mt-0.5">
                                  ⚠️ Escriba tarifa
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                              {c.horas.toFixed(1)} h
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-700 text-sm">
                              {moneda(c.monto)} COP
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {datosReporte.clientes.length > 0 && (
                      <tfoot className="bg-emerald-50/80 border-t-2 border-emerald-200 font-bold text-[#0A2861]">
                        <tr>
                          <td className="py-2.5 px-3">
                            TOTAL GENERAL ({datosReporte.clientes.length} puntos)
                          </td>
                          <td className="py-2.5 px-3 text-center text-amber-800">
                            {datosReporte.totalEntregas} pedidos
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-500">-</td>
                          <td className="py-2.5 px-3 text-center">
                            {datosReporte.totalHoras.toFixed(1)} h
                          </td>
                          <td className="py-2.5 px-3 text-right text-base font-black text-emerald-700">
                            {moneda(datosReporte.totalMonto)} COP
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>

              {/* 2. Historial Detallado de Turnos */}
              {datosReporte.turnos.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                    <Clock size={14} className="text-[#123E8F]" />
                    2. Registro Detallado de Turnos ({datosReporte.turnos.length} registrados)
                  </h4>
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-800 text-white sticky top-0">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Fecha</th>
                          <th className="py-2 px-3 font-semibold">Cliente / Punto</th>
                          <th className="py-2 px-3 font-semibold">Horario</th>
                          <th className="py-2 px-3 font-semibold text-center">Duración</th>
                          <th className="py-2 px-3 font-semibold text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {datosReporte.turnos.map((t, idx) => (
                          <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/70"}>
                            <td className="py-1.5 px-3 font-mono text-slate-700">{t.fecha}</td>
                            <td className="py-1.5 px-3 font-medium text-slate-800">{t.cliente}</td>
                            <td className="py-1.5 px-3 text-slate-500 text-[11px]">
                              {t.inicioHora} - {t.finHora}
                            </td>
                            <td className="py-1.5 px-3 text-center text-slate-600">
                              {t.duracionMin}m ({t.horas.toFixed(1)}h)
                            </td>
                            <td className="py-1.5 px-3 text-right font-semibold text-slate-700">
                              {moneda(t.subtotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. Discriminación Completa de Domicilios / Entregas Realizadas */}
              {datosReporte.entregas.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                      <Package size={14} className="text-[#123E8F]" />
                      3. Discriminación Detallada de Domicilios Realizados ({datosReporte.entregas.length} pedidos)
                    </h4>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Tiempo promedio: <strong>{datosReporte.promedioMinPorEntrega} min</strong> por pedido
                    </span>
                  </div>
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-700 text-white sticky top-0">
                        <tr>
                          <th className="py-2 px-3 font-semibold text-center w-8">#</th>
                          <th className="py-2 px-3 font-semibold">Fecha</th>
                          <th className="py-2 px-3 font-semibold">Cliente / Comercio</th>
                          <th className="py-2 px-3 font-semibold">Dirección / Destino</th>
                          <th className="py-2 px-3 font-semibold text-center">Método Pago</th>
                          <th className="py-2 px-3 font-semibold text-right">Tiempo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {datosReporte.entregas.map((e, idx) => (
                          <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/70"}>
                            <td className="py-1.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                              {idx + 1}
                            </td>
                            <td className="py-1.5 px-3 font-mono text-slate-700">{e.fecha}</td>
                            <td className="py-1.5 px-3 font-medium text-slate-800">{e.cliente}</td>
                            <td className="py-1.5 px-3 text-slate-700 font-normal">{e.destino}</td>
                            <td className="py-1.5 px-3 text-center">
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-100 text-slate-700">
                                {e.metodoPago}
                              </span>
                            </td>
                            <td className="py-1.5 px-3 text-right font-semibold text-slate-700">
                              {e.duracionMin} min
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Vista previa de firmas */}
              <div className="grid grid-cols-2 gap-8 pt-6 border-t border-slate-200 text-center">
                <div>
                  <div className="h-10 border-b border-slate-300 mb-1" />
                  <div className="text-xs font-bold text-slate-800">{nombreDisplay}</div>
                  <div className="text-[11px] text-slate-400">Firma del Mensajero</div>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-300 mb-1" />
                  <div className="text-xs font-bold text-slate-800">Administración AGILK</div>
                  <div className="text-[11px] text-slate-400">Firma de Aprobación</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pie de controles del Modal */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 size={15} className="text-emerald-600" />
            <span>El PDF incluye la liquidación de dinero generado y la discriminación completa de todos los domicilios.</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              id="btn-cancelar-reporte-pdf"
              onClick={onCerrar}
              className="flex-1 sm:flex-initial px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cerrar
            </button>

            <button
              type="button"
              id="btn-imprimir-reporte-pdf"
              onClick={handleImprimir}
              disabled={!datosReporte || cargando}
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              title="Abrir vista para imprimir"
            >
              <Printer size={15} />
              <span className="hidden sm:inline">Imprimir</span>
            </button>

            <button
              type="button"
              id="btn-descargar-reporte-pdf"
              onClick={handleDescargarPDF}
              disabled={!datosReporte || cargando || descargando}
              className="flex-1 sm:flex-initial px-5 py-2 text-xs sm:text-sm font-bold text-white bg-[#123E8F] hover:bg-[#0A2861] rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Download size={16} />
              <span>{descargando ? "Generando PDF…" : "Descargar Reporte PDF"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
