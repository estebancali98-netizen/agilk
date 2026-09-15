import React, { useState } from "react";
import {
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  X,
  Settings2,
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  Clock,
  Volume2,
  VolumeX,
  CalendarDays,
  Wallet,
  Play,
  Sparkles,
  ChevronRight,
  ShieldAlert,
  Info,
} from "lucide-react";
import { NotificacionItem, ConfiguracionNotificaciones } from "../types";
import { reproducirSonidoNotificacion } from "../services/storage";

interface AdminNotificacionesModalProps {
  abierto: boolean;
  onCerrar: () => void;
  notificaciones: NotificacionItem[];
  configuracion: ConfiguracionNotificaciones;
  onGuardarConfiguracion: (config: ConfiguracionNotificaciones) => Promise<void>;
  onMarcarLeida: (id: string) => Promise<void>;
  onMarcarTodasLeidas: () => Promise<void>;
  onEliminarNotificacion: (id: string) => Promise<void>;
  onLimpiarNotificaciones: () => Promise<void>;
  onSimularPrueba: (tipo: "entrega_completada" | "limite_horas") => Promise<void>;
  onIrACalendario?: (fechaIso?: string) => void;
  onIrAPagos?: (usuario?: string) => void;
}

export function AdminNotificacionesModal({
  abierto,
  onCerrar,
  notificaciones,
  configuracion,
  onGuardarConfiguracion,
  onMarcarLeida,
  onMarcarTodasLeidas,
  onEliminarNotificacion,
  onLimpiarNotificaciones,
  onSimularPrueba,
  onIrACalendario,
  onIrAPagos,
}: AdminNotificacionesModalProps) {
  const [filtroTipo, setFiltroTipo] = useState<"todas" | "entregas" | "limites" | "no_leidas">("todas");
  const [mostrarConfig, setMostrarConfig] = useState(false);
  const [guardandoConfig, setGuardandoConfig] = useState(false);
  const [mensajeFeedback, setMensajeFeedback] = useState("");

  // Estado local de configuración
  const [limiteHorasInput, setLimiteHorasInput] = useState<number>(configuracion.limiteHorasDiario || 8);
  const [alertaSonora, setAlertaSonora] = useState<boolean>(configuracion.alertaSonora ?? true);
  const [notificarEntregas, setNotificarEntregas] = useState<boolean>(configuracion.notificarEntregas ?? true);
  const [notificarLimitesHoras, setNotificarLimitesHoras] = useState<boolean>(configuracion.notificarLimitesHoras ?? true);

  if (!abierto) return null;

  const noLeidasCount = notificaciones.filter((n) => !n.leida).length;
  const entregasCount = notificaciones.filter((n) => n.tipo === "entrega_completada").length;
  const limitesCount = notificaciones.filter((n) => n.tipo === "limite_horas").length;

  const notificacionesFiltradas = notificaciones.filter((n) => {
    if (filtroTipo === "no_leidas") return !n.leida;
    if (filtroTipo === "entregas") return n.tipo === "entrega_completada";
    if (filtroTipo === "limites") return n.tipo === "limite_horas";
    return true;
  });

  async function guardarConfig() {
    setGuardandoConfig(true);
    try {
      await onGuardarConfiguracion({
        limiteHorasDiario: Math.max(1, Math.min(24, Number(limiteHorasInput) || 8)),
        alertaSonora,
        notificarEntregas,
        notificarLimitesHoras,
      });
      setMensajeFeedback("Configuración guardada correctamente");
      setTimeout(() => setMensajeFeedback(""), 3000);
      setMostrarConfig(false);
    } catch {
      setMensajeFeedback("Error al guardar la configuración");
    } finally {
      setGuardandoConfig(false);
    }
  }

  function formatearFecha(iso: string) {
    try {
      const fecha = new Date(iso);
      const ahora = new Date();
      const diffMin = Math.round((ahora.getTime() - fecha.getTime()) / 60000);

      if (diffMin < 1) return "Justo ahora";
      if (diffMin < 60) return `Hace ${diffMin} min`;
      if (diffMin < 1440) {
        const horas = Math.floor(diffMin / 60);
        return `Hace ${horas} ${horas === 1 ? "hora" : "horas"}`;
      }

      return fecha.toLocaleDateString("es-CO", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Reciente";
    }
  }

  return (
    <div
      id="modal-notificaciones-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div
        id="modal-notificaciones-container"
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-scale-in"
      >
        {/* Encabezado Superior */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-[#123E8F] to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shadow-inner relative">
              <Bell className="w-5 h-5 text-amber-300" />
              {noLeidasCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 border-2 border-slate-900 rounded-full animate-pulse" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight">Centro de Notificaciones</h2>
                {noLeidasCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold">
                    {noLeidasCount} {noLeidasCount === 1 ? "nueva" : "nuevas"}
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-200/80">
                Avisos en tiempo real de entregas completadas y límites de horas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              id="btn-toggle-config-notif"
              onClick={() => setMostrarConfig(!mostrarConfig)}
              className={`p-2 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer ${
                mostrarConfig
                  ? "bg-amber-400 text-slate-900 font-bold shadow-md"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
              title="Ajustar límites de horas y opciones de alerta"
            >
              <Settings2 size={16} />
              <span className="hidden sm:inline">Límites & Audio</span>
            </button>

            <button
              type="button"
              id="btn-cerrar-modal-notif"
              onClick={onCerrar}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Cerrar ventana"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Notificación de feedback */}
        {mensajeFeedback && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800 flex items-center justify-between">
            <span>{mensajeFeedback}</span>
            <button onClick={() => setMensajeFeedback("")} className="text-emerald-600 hover:text-emerald-900">
              <X size={13} />
            </button>
          </div>
        )}

        {/* Panel Desplegable de Configuración de Límites */}
        {mostrarConfig && (
          <div className="bg-slate-50 border-b border-slate-200 p-4 sm:p-5 text-slate-800 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Settings2 className="text-[#123E8F]" size={18} />
                <h3 className="text-sm font-bold text-slate-900">Reglas de Límites de Horas y Avisos</h3>
              </div>
              <span className="text-xs text-slate-500 font-medium">Configuración de Administrador</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Límite de Horas Diarias */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Clock size={14} className="text-amber-600" />
                      Límite diario por mensajero
                    </label>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                      {limiteHorasInput}h máxima
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Alerta automática tan pronto un mensajero alcance o sobrepase esta cantidad de horas en su jornada.
                  </p>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[6, 7, 8, 9, 10, 12].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setLimiteHorasInput(h)}
                        className={`px-2 py-1 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
                          limiteHorasInput === h
                            ? "bg-[#123E8F] text-white border-[#123E8F] shadow-xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {h}h {h === 8 ? "(Legal)" : ""}
                      </button>
                    ))}
                  </div>

                  <input
                    type="range"
                    min="4"
                    max="14"
                    step="0.5"
                    value={limiteHorasInput}
                    onChange={(e) => setLimiteHorasInput(Number(e.target.value))}
                    className="w-full accent-[#123E8F] cursor-pointer mt-1"
                  />
                </div>
              </div>

              {/* Opciones de sonido y canales */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      {alertaSonora ? (
                        <Volume2 size={14} className="text-emerald-600" />
                      ) : (
                        <VolumeX size={14} className="text-slate-400" />
                      )}
                      Campanilla sonora de aviso
                    </span>
                    <button
                      type="button"
                      onClick={() => reproducirSonidoNotificacion()}
                      className="text-[11px] text-[#123E8F] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Play size={10} /> Probar sonido
                    </button>
                  </label>

                  <div className="flex items-center justify-between text-xs py-1 border-t border-slate-100">
                    <span className="text-slate-600">Sonido en nuevas alertas</span>
                    <input
                      type="checkbox"
                      checked={alertaSonora}
                      onChange={(e) => setAlertaSonora(e.target.checked)}
                      className="w-4 h-4 rounded text-[#123E8F] accent-[#123E8F] cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-t border-slate-100">
                    <span className="text-slate-600">Notificar entregas completadas</span>
                    <input
                      type="checkbox"
                      checked={notificarEntregas}
                      onChange={(e) => setNotificarEntregas(e.target.checked)}
                      className="w-4 h-4 rounded text-[#123E8F] accent-[#123E8F] cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-t border-slate-100">
                    <span className="text-slate-600">Notificar límites de horas</span>
                    <input
                      type="checkbox"
                      checked={notificarLimitesHoras}
                      onChange={(e) => setNotificarLimitesHoras(e.target.checked)}
                      className="w-4 h-4 rounded text-[#123E8F] accent-[#123E8F] cursor-pointer"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={guardarConfig}
                    disabled={guardandoConfig}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-[#123E8F] hover:bg-[#0e3172] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {guardandoConfig ? "Guardando..." : "Guardar Reglas"}
                  </button>
                </div>
              </div>
            </div>

            {/* Acciones de prueba / simulación */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-amber-600 shrink-0" />
                <span className="text-xs font-medium text-amber-900">
                  ¿Deseas comprobar cómo lucen las alertas en vivo?
                </span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onSimularPrueba("entrega_completada")}
                  className="flex-1 sm:flex-initial px-2.5 py-1.5 text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <PackageCheck size={13} className="text-emerald-600" />
                  Simular Entrega
                </button>
                <button
                  type="button"
                  onClick={() => onSimularPrueba("limite_horas")}
                  className="flex-1 sm:flex-initial px-2.5 py-1.5 text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <AlertTriangle size={13} className="text-amber-600" />
                  Simular Límite de Horas
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Barra de Filtros y Acciones Globales */}
        <div className="px-4 py-2.5 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setFiltroTipo("todas")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                filtroTipo === "todas"
                  ? "bg-white text-[#123E8F] shadow-xs border border-slate-300"
                  : "text-slate-600 hover:bg-white/60"
              }`}
            >
              Todas ({notificaciones.length})
            </button>

            <button
              type="button"
              onClick={() => setFiltroTipo("entregas")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                filtroTipo === "entregas"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-white/60"
              }`}
            >
              <PackageCheck size={13} />
              Entregas ({entregasCount})
            </button>

            <button
              type="button"
              onClick={() => setFiltroTipo("limites")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                filtroTipo === "limites"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-white/60"
              }`}
            >
              <AlertTriangle size={13} />
              Límites de Horas ({limitesCount})
            </button>

            {noLeidasCount > 0 && (
              <button
                type="button"
                onClick={() => setFiltroTipo("no_leidas")}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                  filtroTipo === "no_leidas"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-rose-700 bg-rose-50 hover:bg-rose-100"
                }`}
              >
                No leídas ({noLeidasCount})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {noLeidasCount > 0 && (
              <button
                type="button"
                onClick={() => onMarcarTodasLeidas()}
                className="text-slate-600 hover:text-[#123E8F] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                title="Marcar todas como leídas"
              >
                <CheckCheck size={14} />
                <span className="hidden sm:inline">Marcar todas leídas</span>
              </button>
            )}

            {notificaciones.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("¿Deseas vaciar el historial de notificaciones?")) {
                    onLimpiarNotificaciones();
                  }
                }}
                className="text-slate-500 hover:text-rose-600 transition-colors p-1 rounded-md hover:bg-rose-50 cursor-pointer"
                title="Vaciar todo el historial"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Lista de Notificaciones con scroll */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 divide-y divide-slate-100 space-y-2.5">
          {notificacionesFiltradas.length === 0 ? (
            <div className="py-12 px-4 text-center flex flex-col items-center justify-center text-slate-400">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                <BellOff size={26} className="text-slate-400" />
              </div>
              <h4 className="text-sm font-bold text-slate-700">Sin notificaciones en esta sección</h4>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                {filtroTipo === "no_leidas"
                  ? "Estás al día. No tienes alertas pendientes por leer."
                  : "Cuando los mensajeros completen entregas o alcancen sus horas límites, aparecerán registradas aquí."}
              </p>
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSimularPrueba("entrega_completada")}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Probar con entrega demo
                </button>
              </div>
            </div>
          ) : (
            notificacionesFiltradas.map((notif) => {
              const esEntrega = notif.tipo === "entrega_completada";
              const esUrgente = notif.prioridad === "urgente";

              return (
                <div
                  key={notif.id}
                  id={`notif-card-${notif.id}`}
                  className={`p-3.5 rounded-xl border transition-all relative flex flex-col gap-2 ${
                    !notif.leida
                      ? esEntrega
                        ? "bg-emerald-50/40 border-emerald-200 shadow-xs"
                        : "bg-amber-50/50 border-amber-300 shadow-xs"
                      : "bg-white hover:bg-slate-50 border-slate-200"
                  }`}
                >
                  {/* Fila superior: Ícono, título, tiempo y acciones */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {/* Ícono representativo */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          esEntrega
                            ? "bg-emerald-100 text-emerald-700"
                            : esUrgente
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {esEntrega ? (
                          <CheckCircle2 size={20} />
                        ) : esUrgente ? (
                          <ShieldAlert size={20} />
                        ) : (
                          <AlertTriangle size={20} />
                        )}
                      </div>

                      {/* Título y badge */}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4
                            className={`text-xs sm:text-sm font-bold ${
                              !notif.leida ? "text-slate-900" : "text-slate-700"
                            }`}
                          >
                            {notif.titulo}
                          </h4>

                          {/* Pill tipo de alerta */}
                          {esEntrega ? (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Entrega
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                esUrgente
                                  ? "bg-rose-100 text-rose-800 border-rose-200"
                                  : "bg-amber-100 text-amber-800 border-amber-200"
                              }`}
                            >
                              {esUrgente ? "Límite Excedido" : "Aviso de Horas"}
                            </span>
                          )}

                          {!notif.leida && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#123E8F] shrink-0"
                              title="No leída"
                            />
                          )}
                        </div>

                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          {notif.mensaje}
                        </p>
                      </div>
                    </div>

                    {/* Acciones de la tarjeta */}
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">
                        {formatearFecha(notif.fechaIso)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEliminarNotificacion(notif.id)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Eliminar notificación"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Fila inferior de detalles y navegación */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap text-slate-500">
                      {notif.nombreMensajero && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-700">
                          👤 {notif.nombreMensajero}
                        </span>
                      )}
                      {notif.cliente && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-700">
                          🏢 {notif.cliente}
                        </span>
                      )}
                      {typeof notif.duracionMin === "number" && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-700">
                          ⏱️ {notif.duracionMin} min
                        </span>
                      )}
                      {typeof notif.horasTrabajadas === "number" && (
                        <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md text-[11px] font-bold">
                          ⏱️ {notif.horasTrabajadas}h laboradas (Límite {notif.limiteHoras || 8}h)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!notif.leida && (
                        <button
                          type="button"
                          onClick={() => onMarcarLeida(notif.id)}
                          className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                        >
                          Marcar como leída
                        </button>
                      )}

                      {/* Botón interactivo de salto a vista relacionada */}
                      {esEntrega ? (
                        <button
                          type="button"
                          onClick={() => {
                            onMarcarLeida(notif.id);
                            onCerrar();
                            if (onIrACalendario) onIrACalendario(notif.fechaIso);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-[#123E8F] bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <CalendarDays size={12} />
                          Ver en Calendario
                          <ChevronRight size={11} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onMarcarLeida(notif.id);
                            onCerrar();
                            if (onIrAPagos) onIrAPagos(notif.usuario);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Wallet size={12} />
                          Ver Liquidación
                          <ChevronRight size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pie de modal */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Info size={14} className="text-[#123E8F]" />
            <span>Límite activo: <strong>{limiteHorasInput}h</strong> por turno diario</span>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE TOAST FLOTANTE PARA AVISOS EN VIVO
// ============================================================================
interface NotificacionToastProps {
  notificacion: NotificacionItem | null;
  onCerrar: () => void;
  onAbrirCentro: () => void;
}

export function NotificacionToastBanner({
  notificacion,
  onCerrar,
  onAbrirCentro,
}: NotificacionToastProps) {
  if (!notificacion) return null;

  const esEntrega = notificacion.tipo === "entrega_completada";

  return (
    <div
      id="toast-notificacion-en-vivo"
      className="fixed top-5 right-5 z-50 max-w-sm w-full animate-bounce-short cursor-pointer"
      onClick={onAbrirCentro}
    >
      <div
        className={`p-3.5 rounded-2xl shadow-2xl border flex items-start gap-3 backdrop-blur-md ${
          esEntrega
            ? "bg-slate-900/95 text-white border-emerald-500/50"
            : "bg-slate-950/95 text-white border-amber-500/60"
        }`}
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
            esEntrega ? "bg-emerald-500 text-slate-950" : "bg-amber-400 text-slate-950"
          }`}
        >
          {esEntrega ? <PackageCheck size={20} /> : <AlertTriangle size={20} />}
        </div>

        <div className="flex-1 pr-1">
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                esEntrega ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {esEntrega ? "Nueva Entrega" : "Límite de Horas"}
            </span>
            <span className="text-[10px] text-slate-400">Justo ahora</span>
          </div>

          <h5 className="text-xs font-bold mt-1 text-white leading-snug">
            {notificacion.titulo}
          </h5>
          <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
            {notificacion.mensaje}
          </p>

          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span className="text-blue-300 hover:underline font-semibold flex items-center gap-1">
              Ver detalles en panel <ChevronRight size={12} />
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCerrar();
          }}
          className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
          title="Cerrar aviso"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
