import React from "react";
import {
  Package,
  MapPin,
  Compass,
  ExternalLink,
  Navigation,
  X,
  Camera,
  RotateCcw,
  Check,
  CreditCard,
  Banknote,
  Send,
} from "lucide-react";
import { METODOS } from "../Common";
import { EstimacionRuta } from "../../utils/geoUtils";

interface RegistrarPedidoModalProps {
  abierto: boolean;
  destino: string;
  setDestino: (val: string) => void;
  nota: string;
  setNota: (val: string) => void;
  metodoPago: string | null;
  setMetodoPago: (val: string | null) => void;
  foto: string | null;
  setFoto: (val: string | null) => void;
  fotoDatafono: string | null;
  setFotoDatafono: (val: string | null) => void;
  cantidadPedidos: number;
  setCantidadPedidos: (val: number) => void;
  estimacionRuta: EstimacionRuta;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  fotoDatafonoInputRef: React.RefObject<HTMLInputElement | null>;
  onManejarFoto: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onManejarFotoDatafono: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCrearPedido: () => void;
  onCerrar: () => void;
}

export function RegistrarPedidoModal({
  abierto,
  destino,
  setDestino,
  nota,
  setNota,
  metodoPago,
  setMetodoPago,
  foto,
  setFoto,
  fotoDatafono,
  setFotoDatafono,
  cantidadPedidos,
  setCantidadPedidos,
  estimacionRuta,
  fileInputRef,
  fotoDatafonoInputRef,
  onManejarFoto,
  onManejarFotoDatafono,
  onCrearPedido,
  onCerrar,
}: RegistrarPedidoModalProps) {
  if (!abierto) return null;

  return (
    <div
      id="modal-nuevo-pedido-overlay"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
      onClick={onCerrar}
    >
      <div
        id="register-order-form"
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-3 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Package size={18} />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-100">
                Registrar Nuevo Pedido / Despacho
              </h3>
              <p className="text-[11px] text-slate-400">
                Ingresa la dirección de destino y método de pago
              </p>
            </div>
          </div>

          <button
            id="close-order-form-btn"
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Address Input */}
        <div>
          <label className="text-xs font-bold text-slate-300 mb-1.5 block">
            Dirección o punto de entrega *
          </label>
          <div className="relative">
            <input
              id="order-destino-input"
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onCrearPedido()}
              placeholder="Ej: Calle 85 # 11-53, Chapinero o CC Unicentro"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-3 pr-10 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              autoFocus
            />
            <MapPin
              size={18}
              className={`absolute right-3 top-3.5 pointer-events-none ${
                destino ? "text-blue-400" : "text-slate-600"
              }`}
            />
          </div>
        </div>

        {/* Route Calculation Card */}
        {destino.trim().length > 2 && (
          <div
            id="maps-route-estimator-card"
            className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-blue-300 font-bold text-xs">
                <Compass size={14} className="text-blue-400" />
                <span>
                  {estimacionRuta.distanciaKm} km · ~{estimacionRuta.tiempoMin} min
                </span>
              </div>
              <span className="text-[10px] text-blue-400 font-medium">
                Cálculo estimado
              </span>
            </div>

            <div className="flex gap-2">
              <a
                href={estimacionRuta.mapsUrl}
                target="_blank"
                rel="noreferrer"
                id="open-google-maps-btn"
                className="flex-1 py-1.5 px-2 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-blue-500/30 text-blue-300 text-xs font-semibold flex items-center justify-center gap-1 text-center"
              >
                <ExternalLink size={12} /> Google Maps
              </a>
              <a
                href={estimacionRuta.wazeUrl}
                target="_blank"
                rel="noreferrer"
                id="open-waze-btn"
                className="flex-1 py-1.5 px-2 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-blue-500/30 text-blue-300 text-xs font-semibold flex items-center justify-center gap-1 text-center"
              >
                <Navigation size={12} /> Waze
              </a>
            </div>
          </div>
        )}

        {/* Observaciones */}
        <div>
          <label className="text-xs font-bold text-slate-300 mb-1.5 block">
            Nota u observaciones (opcional):
          </label>
          <input
            id="order-nota-input"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onCrearPedido()}
            placeholder="Ej: Apto 302, torre B, timbre dañado..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Foto del paquete */}
        <input
          id="order-photo-file-input"
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onManejarFoto}
          className="hidden"
        />

        {foto ? (
          <div className="flex items-center gap-3 bg-slate-950 p-2 rounded-xl border border-slate-800">
            <img
              src={foto}
              alt="Pedido"
              className="w-14 h-14 rounded-lg object-cover border border-slate-700"
            />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-bold text-emerald-400 block">
                ✓ Foto de paquete adjunta
              </span>
              <button
                type="button"
                onClick={() => setFoto(null)}
                className="text-[11px] text-rose-400 hover:underline mt-1"
              >
                Eliminar foto
              </button>
            </div>
          </div>
        ) : (
          <button
            id="take-photo-btn"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-3 rounded-xl border border-dashed border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-800/50"
          >
            <Camera size={14} className="text-blue-400" />
            <span>Tomar foto del paquete (opcional)</span>
          </button>
        )}

        {/* Método de Pago Selector */}
        <div>
          <label className="text-xs font-bold text-slate-300 mb-1.5 block">
            Método de pago *
          </label>
          <div className="grid grid-cols-3 gap-2">
            {METODOS.map((m) => {
              const Icon = m.icon;
              const activo = metodoPago === m.id;
              return (
                <button
                  key={m.id}
                  id={`metodo-pago-${m.id}`}
                  type="button"
                  onClick={() => setMetodoPago(m.id)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                    activo
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 border border-blue-400"
                      : "bg-slate-950 text-slate-400 border border-slate-800 hover:bg-slate-800"
                  }`}
                >
                  <Icon size={16} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Voucher Datáfono Requerido */}
        {metodoPago === "datafono" && (
          <div
            id="datafono-evidence-box"
            className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <CreditCard size={14} className="text-emerald-400" />
                <span>Voucher de Datáfono</span>
              </div>
              <span className="text-[10px] font-black uppercase text-rose-400 bg-rose-500/20 px-1.5 py-0.5 rounded">
                Obligatorio *
              </span>
            </div>

            <p className="text-[11px] text-emerald-200">
              Al cobrar con datáfono debes registrar el voucher o comprobante firmado:
            </p>

            <input
              id="datafono-voucher-file-input"
              ref={fotoDatafonoInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onManejarFotoDatafono}
              className="hidden"
            />

            {fotoDatafono ? (
              <div className="flex items-center gap-3 bg-slate-900/90 p-2 rounded-lg border border-emerald-500/30">
                <img
                  src={fotoDatafono}
                  alt="Voucher"
                  className="w-12 h-12 rounded-lg object-cover border border-emerald-500/40"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                    <Check size={13} /> Voucher adjunto
                  </div>
                  <div className="flex gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => fotoDatafonoInputRef.current?.click()}
                      className="text-[11px] text-blue-400 font-semibold"
                    >
                      Repetir
                    </button>
                    <button
                      type="button"
                      onClick={() => setFotoDatafono(null)}
                      className="text-[11px] text-rose-400 font-semibold"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                id="take-datafono-voucher-btn"
                onClick={() => fotoDatafonoInputRef.current?.click()}
                className="py-3 rounded-xl bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/30 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Camera size={15} />
                <span>Tomar foto del voucher de datáfono *</span>
              </button>
            )}
          </div>
        )}

        {/* Multi-Order Quantity */}
        <div>
          <label className="text-xs font-bold text-slate-300 mb-1.5 block">
            Cantidad de pedidos (Mismo destino/ruta):
          </label>
          <input
            id="order-cantidad-input"
            type="number"
            min="1"
            value={cantidadPedidos}
            onChange={(e) => setCantidadPedidos(parseInt(e.target.value) || 1)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100"
          />
        </div>

        {/* Submit Button */}
        <button
          id="submit-order-saliendo-btn"
          type="button"
          onClick={onCrearPedido}
          disabled={
            !destino.trim() ||
            !metodoPago ||
            (metodoPago === "datafono" && !fotoDatafono)
          }
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"
        >
          <Send size={15} />
          <span>
            {metodoPago === "datafono" && !fotoDatafono
              ? "Adjunta el voucher de datáfono"
              : `Marcar Saliendo (${estimacionRuta.distanciaKm} km)`}
          </span>
        </button>
      </div>
    </div>
  );
}
