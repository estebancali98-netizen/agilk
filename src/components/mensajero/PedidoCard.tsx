import React, { useState } from "react";
import {
  Package,
  Clock,
  MapPin,
  ExternalLink,
  Navigation,
  Smartphone,
  CreditCard,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Check,
  Copy,
  ChevronDown,
  ChevronUp,
  Banknote,
  Phone,
} from "lucide-react";
import { Pedido, TipoNovedad } from "../../types";
import { METODOS } from "../Common";

interface PedidoCardProps {
  key?: React.Key;
  pedido: Pedido;
  indice: number;
  opcionesNovedades: {
    tipo: TipoNovedad;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    color: string;
    bg: string;
  }[];
  onMarcarEntregado: (id: number) => void;
  onAbrirNovedad: (pedidoId: number, novedad: any) => void;
  onVerFotoModal: (foto: { titulo: string; url: string; detalle?: string }) => void;
  onContactarWhatsApp: (pedido: Pedido) => void;
  onCopiarTexto: (texto: string) => void;
}

export function PedidoCard({
  pedido,
  indice,
  opcionesNovedades,
  onMarcarEntregado,
  onAbrirNovedad,
  onVerFotoModal,
  onContactarWhatsApp,
  onCopiarTexto,
}: PedidoCardProps) {
  const [mostrarNovedades, setMostrarNovedades] = useState(false);
  const MetodoIcon = METODOS.find((m) => m.id === pedido.metodoPago)?.icon || Banknote;
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    pedido.destino
  )}`;
  const wazeUrl = `https://waze.com/ul?q=${encodeURIComponent(pedido.destino)}&navigate=yes`;

  const isSaliendo = pedido.estado === "saliendo";
  const isEntregado = pedido.estado === "entregado";

  const hora = (ts: number | null) =>
    ts
      ? new Date(ts).toLocaleTimeString("es-CO", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  return (
    <div
      id={`pedido-item-${pedido.id}`}
      className={`w-full rounded-2xl bg-slate-900/90 border transition-all p-3.5 sm:p-4 flex flex-col gap-3 shadow-md relative overflow-hidden ${
        isSaliendo
          ? "border-blue-500/50 shadow-blue-950/30"
          : "border-slate-800 opacity-90"
      }`}
    >
      {/* Left decorative accent line */}
      <div
        className={`absolute top-0 bottom-0 left-0 w-1.5 ${
          isSaliendo ? "bg-blue-500" : "bg-emerald-500"
        }`}
      />

      {/* Top Header: Badge, Destination & Status */}
      <div className="flex items-start justify-between gap-2 pl-1">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          {pedido.foto ? (
            <img
              src={pedido.foto}
              alt="Comprobante"
              onClick={() =>
                onVerFotoModal({
                  titulo: "Foto del Paquete",
                  url: pedido.foto!,
                  detalle: pedido.destino,
                })
              }
              className="w-11 h-11 rounded-xl object-cover ring-1 ring-slate-700 shrink-0 cursor-pointer hover:opacity-80 transition-opacity mt-0.5"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <Package size={20} />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                #{indice + 1}
              </span>
              {pedido.cliente && (
                <span className="text-[10px] font-bold text-blue-400">
                  {pedido.cliente}
                </span>
              )}
            </div>

            <div className="text-sm sm:text-base font-bold text-slate-100 mt-1 leading-snug break-words">
              {pedido.destino}
              <button
                type="button"
                onClick={() => onCopiarTexto(pedido.destino)}
                className="ml-2 text-[11px] text-blue-400 hover:text-blue-300 inline-flex items-center gap-0.5"
                title="Copiar dirección"
              >
                <Copy size={11} /> copiar
              </button>
            </div>

            {pedido.nota && (
              <div className="text-xs text-slate-400 mt-1 italic">
                "{pedido.nota}"
              </div>
            )}
          </div>
        </div>

        {/* Status Pill */}
        <span
          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 ${
            isSaliendo
              ? "bg-blue-500/20 text-blue-300 border border-blue-500/40 animate-pulse"
              : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
          }`}
        >
          {isSaliendo ? "En Ruta" : "Entregado"}
        </span>
      </div>

      {/* Meta Row: Timestamps & Payment Method */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 bg-slate-950/50 p-2 rounded-xl border border-slate-800 pl-2">
        <div className="flex items-center gap-1">
          <Clock size={12} className="text-slate-500" />
          <span>Salió {hora(pedido.salidaTs)}</span>
        </div>

        {pedido.entregaTs && (
          <div className="flex items-center gap-1 text-emerald-400 font-medium">
            <span>· Entregado {hora(pedido.entregaTs)}</span>
          </div>
        )}

        {pedido.distanciaKm ? (
          <div className="text-blue-400 font-medium">
            · {pedido.distanciaKm} km (~{pedido.tiempoEstimadoMin || 15}m)
          </div>
        ) : null}

        <div className="flex items-center gap-1 font-semibold text-slate-300 ml-auto">
          <MetodoIcon size={12} className="text-slate-400" />
          <span className="capitalize">{pedido.metodoPago}</span>
        </div>
      </div>

      {/* Comprobante de Datáfono si aplica */}
      {pedido.metodoPago === "datafono" && (
        <div>
          {pedido.fotoDatafono ? (
            <button
              type="button"
              id={`btn-ver-voucher-${pedido.id}`}
              onClick={() =>
                onVerFotoModal({
                  titulo: "Comprobante / Voucher de Datáfono",
                  url: pedido.fotoDatafono!,
                  detalle: `Destino: ${pedido.destino}`,
                })
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition-colors"
            >
              <CreditCard size={13} className="text-emerald-400" />
              <span>Ver Voucher de Datáfono</span>
              <Eye size={12} />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
              <AlertTriangle size={12} className="text-rose-400" />
              Sin comprobante de datáfono adjunto
            </span>
          )}
        </div>
      )}

      {/* Historial de Novedades Registradas */}
      {pedido.novedades && pedido.novedades.length > 0 && (
        <div className="flex flex-col gap-1 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2 text-xs">
          <div className="flex items-center gap-1 text-amber-300 font-bold text-[11px]">
            <AlertTriangle size={12} />
            <span>Novedades Registradas:</span>
          </div>
          {pedido.novedades.map((nov) => (
            <div key={nov.id} className="text-amber-200 pl-1">
              <strong>{nov.label}</strong> · {nov.fechaLegible}
              {nov.nota && <div className="text-[11px] text-amber-300/80">"{nov.nota}"</div>}
            </div>
          ))}
        </div>
      )}

      {/* Acciones de Pedidos en Ruta */}
      {isSaliendo && (
        <div className="flex flex-col gap-2 pt-1 border-t border-slate-800">
          {/* Quick Navigation / Contact Bar */}
          <div className="grid grid-cols-3 gap-2">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              id={`nav-maps-btn-${pedido.id}`}
              className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 text-center active:scale-95 transition-all"
            >
              <MapPin size={13} className="text-blue-400" />
              <span>Maps</span>
            </a>

            <a
              href={wazeUrl}
              target="_blank"
              rel="noreferrer"
              id={`nav-waze-btn-${pedido.id}`}
              className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 text-center active:scale-95 transition-all"
            >
              <Navigation size={13} className="text-teal-400" />
              <span>Waze</span>
            </a>

            <button
              type="button"
              id={`nav-whatsapp-btn-${pedido.id}`}
              onClick={() => onContactarWhatsApp(pedido)}
              className="py-2 px-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-all"
              title="Avisar que voy en camino"
            >
              <Smartphone size={13} />
              <span>Avisar WA</span>
            </button>
          </div>

          {/* Novedades Dropdown Selector */}
          <div>
            <button
              type="button"
              onClick={() => setMostrarNovedades(!mostrarNovedades)}
              className="w-full py-1.5 px-2 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-300 text-[11px] font-semibold flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-1">
                <AlertTriangle size={11} className="text-amber-400" />
                Reportar Novedad o Retraso
              </span>
              {mostrarNovedades ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {mostrarNovedades && (
              <div className="grid grid-cols-2 gap-1.5 mt-2 p-2 bg-slate-950 rounded-xl border border-slate-800 animate-fadeIn">
                {opcionesNovedades.map((opc) => {
                  const Icon = opc.icon;
                  return (
                    <button
                      key={opc.tipo}
                      id={`btn-novedad-${pedido.id}-${opc.tipo}`}
                      type="button"
                      onClick={() => {
                        onAbrirNovedad(pedido.id, opc);
                        setMostrarNovedades(false);
                      }}
                      className="p-2 rounded-lg border text-left flex items-center gap-1.5 text-xs font-semibold hover:opacity-90 active:scale-95 transition-all"
                      style={{
                        backgroundColor: opc.bg,
                        borderColor: `${opc.color}40`,
                        color: opc.color,
                      }}
                    >
                      <Icon size={13} />
                      <span className="truncate">{opc.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Primary Action: Marcar como Entregado */}
          <button
            id={`btn-entregar-${pedido.id}`}
            type="button"
            onClick={() => onMarcarEntregado(pedido.id)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-[0.98] transition-all cursor-pointer mt-1"
          >
            <CheckCircle2 size={18} />
            <span>Marcar como Entregado</span>
          </button>
        </div>
      )}
    </div>
  );
}
