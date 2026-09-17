import React from "react";
import {
  MapPin,
  Phone,
  MessageSquare,
  Check,
  X,
  Zap,
  DollarSign,
  Package,
  Copy,
  Clock,
  Sparkles,
  Smartphone,
} from "lucide-react";
import { PedidoCliente } from "../../types";

interface SolicitudesComercioListProps {
  pedidos: PedidoCliente[];
  clienteNombre: string;
  procesandoPedidoId: string | null;
  onAceptar: (p: PedidoCliente) => void;
  onRechazar: (p: PedidoCliente) => void;
  onCopiarTexto: (texto: string) => void;
}

export function SolicitudesComercioList({
  pedidos,
  clienteNombre,
  procesandoPedidoId,
  onAceptar,
  onRechazar,
  onCopiarTexto,
}: SolicitudesComercioListProps) {
  if (pedidos.length === 0) return null;

  return (
    <div
      id="solicitudes-comercio-container"
      className="w-full flex flex-col gap-3 p-3.5 rounded-2xl bg-gradient-to-br from-blue-950/80 via-slate-900 to-indigo-950/80 border-2 border-blue-500/60 shadow-xl shadow-blue-950/50"
    >
      {/* Header Notification */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-80"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-blue-500"></span>
          </span>
          <span className="text-xs sm:text-sm font-black text-blue-200">
            Nueva Solicitud de Pedido ({pedidos.length})
          </span>
        </div>
        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/40 animate-pulse">
          Acción Requerida
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {pedidos.map((p) => {
          const isUrgente = p.prioridad === "urgente";
          const procesando = procesandoPedidoId === p.id;

          return (
            <div
              key={p.id}
              id={`solicitud-pedido-${p.id}`}
              className="w-full bg-slate-900/90 rounded-xl border border-blue-500/30 p-3.5 flex flex-col gap-3 shadow-md relative overflow-hidden"
            >
              {/* Urgent Accent Strip */}
              {isUrgente && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-amber-500" />
              )}

              {/* Destination & Price */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      Despacho
                    </span>
                    {isUrgente && (
                      <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-0.5">
                        <Zap size={10} /> URGENTE
                      </span>
                    )}
                    {p.numeroFactura && (
                      <span className="text-[11px] font-semibold text-slate-400">
                        #{p.numeroFactura}
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-1.5 mt-1.5">
                    <MapPin size={16} className="text-blue-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm sm:text-base font-bold text-slate-100 leading-snug break-words">
                        {p.destino}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopiarTexto(p.destino)}
                        className="ml-2 text-[11px] text-blue-400 hover:text-blue-300 inline-flex items-center gap-0.5"
                        title="Copiar dirección"
                      >
                        <Copy size={11} /> copiar
                      </button>
                    </div>
                  </div>
                </div>

                {/* Amount to collect */}
                <div className="text-right shrink-0 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700/60">
                  {p.valorCobrar ? (
                    <>
                      <div className="text-sm sm:text-base font-black text-emerald-400">
                        ${Number(p.valorCobrar).toLocaleString("es-CO")}
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">
                        {p.metodoPago}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs font-bold text-slate-300 uppercase">
                      {p.metodoPago}
                    </div>
                  )}
                </div>
              </div>

              {/* Recipient & Package details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                {p.destinatarioNombre && (
                  <div className="flex items-center gap-1.5 text-slate-300 truncate">
                    <span className="text-slate-500 font-semibold">Cliente:</span>
                    <span className="font-bold text-slate-200 truncate">
                      {p.destinatarioNombre}
                    </span>
                  </div>
                )}

                {p.destinatarioTelefono && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-semibold">Tel:</span>
                    <span className="font-bold text-slate-200">
                      {p.destinatarioTelefono}
                    </span>
                    <div className="flex items-center gap-1 ml-auto">
                      <a
                        href={`tel:${p.destinatarioTelefono}`}
                        className="p-1 rounded bg-blue-500/20 text-blue-300 hover:bg-blue-500/30"
                        title="Llamar"
                      >
                        <Phone size={12} />
                      </a>
                      <a
                        href={`https://wa.me/57${p.destinatarioTelefono.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                        title="WhatsApp"
                      >
                        <Smartphone size={12} />
                      </a>
                    </div>
                  </div>
                )}

                {p.tipoPaquete && (
                  <div className="flex items-center gap-1 text-slate-400">
                    <Package size={12} className="text-slate-500" />
                    <span>{p.tipoPaquete}</span>
                  </div>
                )}

                {p.vueltasDe && (
                  <div className="text-amber-300 font-medium">
                    Cambio de: ${Number(p.vueltasDe).toLocaleString("es-CO")}
                  </div>
                )}
              </div>

              {p.nota && (
                <div className="text-xs bg-amber-500/10 border border-amber-500/20 text-amber-200 p-2 rounded-lg italic">
                  "{p.nota}"
                </div>
              )}

              {/* Big Ergonomic Decision Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  id={`btn-rechazar-solicitud-${p.id}`}
                  type="button"
                  disabled={procesando}
                  onClick={() => onRechazar(p)}
                  className="py-3 px-3 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <X size={15} />
                  <span>No Aceptar</span>
                </button>

                <button
                  id={`btn-aceptar-solicitud-${p.id}`}
                  type="button"
                  disabled={procesando}
                  onClick={() => onAceptar(p)}
                  className="py-3 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Check size={16} />
                  <span>{procesando ? "Aceptando..." : "✓ Aceptar Pedido"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
