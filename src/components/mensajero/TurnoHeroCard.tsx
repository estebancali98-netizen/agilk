import React, { useState, useEffect } from "react";
import {
  Building2,
  Navigation,
  Camera,
  RotateCcw,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Power,
  Eye,
} from "lucide-react";
import { UbicacionCoords } from "../../types";
import { LiveGPSMap } from "../LiveGPSMap";

interface TurnoHeroCardProps {
  turnoActivo: boolean;
  cliente: string;
  turnoInicioTs: number | null;
  fotoPunto: string | null;
  coords: UbicacionCoords | null;
  errorUbicacion: string;
  nombre: string;
  activosCount: number;
  seleccionandoCliente: boolean;
  pasoIniciarTurno: "cliente" | "foto";
  clientesDisponibles: Record<string, { tarifaHora: number; direccion?: string }>;
  clienteSeleccionadoTemp: string;
  fotoPuntoTemp: string | null;
  errorFotoPunto: string;
  iniciandoTurno: boolean;
  exigirFotoPunto: boolean;
  fotoPuntoInputRef: React.RefObject<HTMLInputElement | null>;
  onAbrirSelectorCliente: () => void;
  onCancelarSeleccionCliente: () => void;
  onSeleccionarClienteParaTurno: (c: string) => void;
  onPasoCliente: () => void;
  onManejarFotoPunto: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onEliminarFotoPuntoTemp: () => void;
  onConfirmarInicioTurno: () => void;
  onFinalizarTurno: () => void;
  onVerFotoModal: (foto: { titulo: string; url: string; detalle?: string }) => void;
}

export function TurnoHeroCard({
  turnoActivo,
  cliente,
  turnoInicioTs,
  fotoPunto,
  coords,
  errorUbicacion,
  nombre,
  activosCount,
  seleccionandoCliente,
  pasoIniciarTurno,
  clientesDisponibles,
  clienteSeleccionadoTemp,
  fotoPuntoTemp,
  errorFotoPunto,
  iniciandoTurno,
  exigirFotoPunto,
  fotoPuntoInputRef,
  onAbrirSelectorCliente,
  onCancelarSeleccionCliente,
  onSeleccionarClienteParaTurno,
  onPasoCliente,
  onManejarFotoPunto,
  onEliminarFotoPuntoTemp,
  onConfirmarInicioTurno,
  onFinalizarTurno,
  onVerFotoModal,
}: TurnoHeroCardProps) {
  const [mapaExpandido, setMapaExpandido] = useState(false);
  const [tiempoTranscurrido, setTiempoTranscurrido] = useState<string>("");

  useEffect(() => {
    if (!turnoActivo || !turnoInicioTs) {
      setTiempoTranscurrido("");
      return;
    }

    function actualizarTimer() {
      const ahora = Date.now();
      const diffMin = Math.max(0, Math.floor((ahora - (turnoInicioTs || ahora)) / 60000));
      const horas = Math.floor(diffMin / 60);
      const mins = diffMin % 60;
      if (horas > 0) {
        setTiempoTranscurrido(`${horas}h ${mins}m`);
      } else {
        setTiempoTranscurrido(`${mins}m`);
      }
    }

    actualizarTimer();
    const interval = setInterval(actualizarTimer, 30000);
    return () => clearInterval(interval);
  }, [turnoActivo, turnoInicioTs]);

  if (turnoActivo) {
    return (
      <div
        id="turno-hero-card-activo"
        className="w-full rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700/80 shadow-lg p-4 flex flex-col gap-3 transition-all"
      >
        {/* Top Header of Active Shift */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
              Turno en Curso
            </span>
            {tiempoTranscurrido && (
              <span className="text-[11px] font-bold text-slate-300 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700 flex items-center gap-1">
                <Clock size={10} className="text-amber-400" />
                {tiempoTranscurrido}
              </span>
            )}
          </div>

          <button
            id="finalizar-turno-btn"
            type="button"
            onClick={onFinalizarTurno}
            disabled={activosCount > 0}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activosCount > 0
                ? "bg-slate-800/80 text-slate-500 border border-slate-700/50 cursor-not-allowed opacity-60"
                : "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 active:scale-95 shadow-sm"
            }`}
            title={
              activosCount > 0
                ? "Debes entregar los pedidos activos antes de finalizar el turno"
                : "Finalizar jornada laboral"
            }
          >
            <Power size={13} />
            <span>Fin Turno</span>
          </button>
        </div>

        {/* Client / Venue and GPS Info */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-700/60">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Building2 size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 font-medium leading-none">
                Sede / Establecimiento
              </div>
              <div className="text-sm font-bold text-slate-100 truncate">
                {cliente || "Directo"}
              </div>
            </div>
          </div>

          {/* GPS Live Status Pill */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 px-2.5 py-1 rounded-xl text-[11px] text-slate-300">
              <Navigation size={12} className="text-blue-400 animate-spin-slow" />
              <span>{errorUbicacion ? "Buscando GPS..." : "GPS Activo"}</span>
            </div>

            <button
              type="button"
              onClick={() => setMapaExpandido(!mapaExpandido)}
              className="px-2 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-all"
            >
              <span>Mapa</span>
              {mapaExpandido ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          </div>
        </div>

        {/* Opening Photo preview if available */}
        {fotoPunto && (
          <div
            id="turno-foto-punto-preview"
            onClick={() =>
              onVerFotoModal({
                titulo: "Foto del Punto de Inicio de Turno",
                url: fotoPunto,
                detalle: `Cliente: ${cliente || "Punto de salida"}`,
              })
            }
            className="flex items-center justify-between p-2 rounded-xl bg-slate-800/60 border border-slate-700 hover:bg-slate-800 cursor-pointer transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={fotoPunto}
                alt="Foto de apertura"
                className="w-9 h-9 rounded-lg object-cover ring-1 ring-slate-700"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-200">
                  Foto de Apertura Verificada
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Toca para ver la foto registrada al inicio
                </div>
              </div>
            </div>
            <Eye size={14} className="text-blue-400 mr-1" />
          </div>
        )}

        {/* GPS Map Expandable */}
        {mapaExpandido && (
          <div className="mt-1 rounded-xl overflow-hidden border border-slate-700 shadow-inner">
            <LiveGPSMap coords={coords} errorUbicacion={errorUbicacion} usuario={nombre} />
          </div>
        )}
      </div>
    );
  }

  // Turno Inactivo: Banner & Apertura Flow
  return (
    <div className="w-full flex flex-col gap-3">
      {!seleccionandoCliente ? (
        <div
          id="aviso-turno-obligatorio"
          className="w-full rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 border border-indigo-900/60 shadow-xl p-5 flex flex-col items-center text-center gap-3 relative overflow-hidden"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 ring-4 ring-slate-800">
            <Camera size={24} />
          </div>

          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-100">
              ¡Hola, {nombre}!
            </h2>
            <p className="text-xs text-slate-300 max-w-xs mt-1 leading-relaxed">
              Para recibir pedidos y comenzar a registrar entregas, abre tu turno seleccionando la sede asignada.
            </p>
          </div>

          <button
            id="iniciar-turno-banner-btn"
            type="button"
            onClick={onAbrirSelectorCliente}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles size={16} />
            <span>Aperturar Turno Ahora</span>
          </button>
        </div>
      ) : (
        /* Selector de Cliente y Foto de Punto (Wizard) */
        <div
          id="cliente-selector-box"
          className="w-full rounded-2xl bg-slate-800/95 border border-slate-700 shadow-2xl p-4 flex flex-col gap-3"
        >
          {pasoIniciarTurno === "cliente" ? (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-slate-700">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <h3 className="font-bold text-sm text-slate-100">
                    Selecciona el Comercio / Sede
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-blue-400">
                  Paso 1 de 2
                </span>
              </div>

              <p className="text-xs text-slate-400">
                Elige el establecimiento donde prestarás el servicio de domicilios durante esta jornada:
              </p>

              {Object.keys(clientesDisponibles).length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs text-center">
                  No hay clientes registrados en la plataforma. Contacta al administrador.
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                  {Object.keys(clientesDisponibles)
                    .filter((k) => clientesDisponibles[k]?.tarifaHora !== undefined)
                    .map((c) => (
                      <button
                        key={c}
                        id={`select-cliente-${c.replace(/\s+/g, "-").toLowerCase()}`}
                        type="button"
                        onClick={() => onSeleccionarClienteParaTurno(c)}
                        className="w-full p-3 rounded-xl bg-slate-900/90 hover:bg-slate-700/80 border border-slate-700 hover:border-blue-500/60 active:scale-[0.98] transition-all flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-slate-800 text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            <Building2 size={16} />
                          </div>
                          <div className="text-left min-w-0">
                            <div className="font-bold text-sm text-slate-200 group-hover:text-white truncate">
                              {c}
                            </div>
                            {clientesDisponibles[c]?.direccion && (
                              <div className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                                <MapPin size={10} />
                                {clientesDisponibles[c].direccion}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-blue-400 group-hover:translate-x-0.5 transition-transform">
                          Elegir →
                        </span>
                      </button>
                    ))}
                </div>
              )}

              <button
                id="cancelar-seleccion-cliente-btn"
                type="button"
                onClick={onCancelarSeleccionCliente}
                className="w-full py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 text-xs font-semibold hover:bg-slate-700/40 transition-all"
              >
                Cancelar
              </button>
            </>
          ) : (
            /* Paso 2: Fotografía del Punto */
            <>
              <div className="flex items-center justify-between pb-2 border-b border-slate-700">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <h3 className="font-bold text-sm text-slate-100">
                    Foto de Apertura
                  </h3>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    exigirFotoPunto
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      : "bg-slate-700 text-slate-300"
                  }`}
                >
                  {exigirFotoPunto ? "Obligatoria" : "Opcional"}
                </span>
              </div>

              <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700/80 text-xs">
                <div className="text-slate-400 text-[11px]">Sede seleccionada:</div>
                <div className="font-bold text-sm text-slate-100">
                  {clienteSeleccionadoTemp}
                </div>
              </div>

              <input
                ref={fotoPuntoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={onManejarFotoPunto}
              />

              {fotoPuntoTemp ? (
                <div className="flex flex-col gap-2 bg-slate-900/90 p-2.5 rounded-xl border border-slate-700">
                  <img
                    src={fotoPuntoTemp}
                    alt="Vista previa"
                    className="w-full max-h-48 object-cover rounded-lg border border-slate-700"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fotoPuntoInputRef.current?.click()}
                      className="flex-1 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 flex items-center justify-center gap-1"
                    >
                      <RotateCcw size={12} /> Repetir foto
                    </button>
                    <button
                      type="button"
                      onClick={onEliminarFotoPuntoTemp}
                      className="px-3 py-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/30 text-xs font-semibold hover:bg-rose-500/20"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  id="tomar-foto-punto-btn"
                  onClick={() => fotoPuntoInputRef.current?.click()}
                  className="w-full py-6 rounded-xl border-2 border-dashed border-slate-600 hover:border-blue-500 bg-slate-900/50 hover:bg-slate-900 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group"
                >
                  <div className="p-3 rounded-full bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                    <Camera size={22} />
                  </div>
                  <div className="text-center">
                    <span className="font-bold text-xs text-slate-200 block">
                      {exigirFotoPunto ? "Tomar Foto de la Sede / Punto *" : "Tomar Foto de la Sede (Opcional)"}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Toca aquí para abrir la cámara
                    </span>
                  </div>
                </button>
              )}

              {errorFotoPunto && (
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center font-medium">
                  {errorFotoPunto}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onPasoCliente}
                  className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold hover:bg-slate-700/50"
                >
                  ← Cambiar sede
                </button>
                <button
                  type="button"
                  id="confirmar-inicio-turno-btn"
                  onClick={onConfirmarInicioTurno}
                  disabled={iniciandoTurno || (exigirFotoPunto && !fotoPuntoTemp)}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all"
                >
                  {iniciandoTurno ? "Iniciando…" : "¡Comenzar Turno!"}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
