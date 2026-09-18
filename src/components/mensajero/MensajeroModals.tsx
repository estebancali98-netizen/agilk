import React, { useRef } from "react";
import {
  X,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
  Building,
  Check,
  CreditCard,
  Camera,
  AlertTriangle,
  UploadCloud,
} from "lucide-react";
import { TipoNovedad, Pedido } from "../../types";

// 1. Visor de Foto Ampliada
interface FotoModalProps {
  fotoModal: { titulo: string; url: string; detalle?: string } | null;
  onCerrar: () => void;
}

export function FotoModalViewer({ fotoModal, onCerrar }: FotoModalProps) {
  if (!fotoModal) return null;

  return (
    <div
      id="modal-visor-foto-overlay"
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
      onClick={onCerrar}
    >
      <div
        id="modal-visor-foto-card"
        className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-4 flex flex-col gap-3 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-100">{fotoModal.titulo}</h3>
          <button
            type="button"
            onClick={onCerrar}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        {fotoModal.detalle && (
          <div className="text-xs text-slate-400">{fotoModal.detalle}</div>
        )}

        <img
          src={fotoModal.url}
          alt={fotoModal.titulo}
          className="w-full max-h-[70vh] object-contain rounded-2xl bg-black border border-slate-800"
        />

        <button
          type="button"
          id="cerrar-visor-foto-btn"
          onClick={onCerrar}
          className="w-full py-2.5 rounded-xl border border-slate-700 text-slate-300 font-semibold text-xs hover:bg-slate-800 transition-colors"
        >
          Cerrar imagen
        </button>
      </div>
    </div>
  );
}

// 2. Modal de Registro de Novedad
interface NovedadModalProps {
  novedadActiva: {
    pedidoId: number;
    opcion: {
      tipo: TipoNovedad;
      label: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
      color: string;
      bg: string;
    };
  } | null;
  notaNovedad: string;
  setNotaNovedad: (val: string) => void;
  guardandoNovedad: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
}

export function NovedadModalDialog({
  novedadActiva,
  notaNovedad,
  setNotaNovedad,
  guardandoNovedad,
  onConfirmar,
  onCerrar,
}: NovedadModalProps) {
  if (!novedadActiva) return null;
  const { opcion } = novedadActiva;
  const Icon = opcion.icon;

  return (
    <div
      id="modal-confirmar-novedad-backdrop"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
      onClick={onCerrar}
    >
      <div
        id="modal-confirmar-novedad-card"
        className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-3 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div
              className="p-2 rounded-xl text-white"
              style={{ backgroundColor: opcion.color }}
            >
              <Icon size={18} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-100">
                Reportar Novedad en Ruta
              </h3>
              <p className="text-[11px] text-slate-400">{opcion.label}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-300 mb-1.5 block">
            Detalle o nota adicional (opcional):
          </label>
          <textarea
            id="nota-novedad-input"
            value={notaNovedad}
            onChange={(e) => setNotaNovedad(e.target.value)}
            placeholder="Ej: Llevo 10 minutos esperando en la reja, no abren el citófono..."
            rows={3}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            id="cancelar-novedad-btn"
            onClick={onCerrar}
            className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 font-semibold text-xs hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            id="confirmar-guardar-novedad-btn"
            onClick={onConfirmar}
            disabled={guardandoNovedad}
            className="flex-1 py-3 rounded-xl text-white font-bold text-xs shadow-lg active:scale-95 transition-all disabled:opacity-50"
            style={{ backgroundColor: opcion.color }}
          >
            {guardandoNovedad ? "Guardando…" : "Guardar Novedad"}
          </button>
        </div>
      </div>
    </div>
  );
}

// 3. Modal de Confirmación al Cerrar Sesión con Turno Activo
interface ConfirmarSalidaModalProps {
  activo: boolean;
  cliente: string;
  activosCount: number;
  onFinalizarYSalir: () => void;
  onCancelar: () => void;
}

export function ConfirmarSalidaModal({
  activo,
  cliente,
  activosCount,
  onFinalizarYSalir,
  onCancelar,
}: ConfirmarSalidaModalProps) {
  if (!activo) return null;

  return (
    <div
      id="modal-confirmar-salida-overlay"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
      onClick={onCancelar}
    >
      <div
        id="modal-confirmar-salida-card"
        className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-5 flex flex-col gap-3 shadow-2xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
          <ShieldAlert size={24} />
        </div>

        <div>
          <h3 className="font-bold text-base text-slate-100">
            Tienes un turno activo
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Sede: {cliente || "Punto de salida"}
          </p>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Para cerrar sesión de la aplicación, primero debes finalizar tu turno de manera obligatoria.
          {activosCount > 0 && " (Debes completar las entregas en ruta primero)."}
        </p>

        <div className="flex flex-col gap-2 pt-2">
          {activosCount === 0 && (
            <button
              type="button"
              id="btn-confirm-finalizar-y-salir"
              onClick={onFinalizarYSalir}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 active:scale-95 transition-all"
            >
              Finalizar turno y cerrar sesión
            </button>
          )}

          <button
            type="button"
            id="btn-cancelar-salida"
            onClick={onCancelar}
            className="w-full py-2.5 rounded-xl border border-slate-700 text-slate-300 font-semibold text-xs hover:bg-slate-800 transition-colors"
          >
            Continuar en la aplicación
          </button>
        </div>
      </div>
    </div>
  );
}

// 4. Modal de Resumen al Finalizar Turno
interface FinTurnoExitosoModalProps {
  modalFinTurno: {
    duracionMin: number;
    cliente: string;
    entregasTotal: number;
  } | null;
  onNuevoTurno: () => void;
  onCerrarSesion: () => void;
}

export function FinTurnoExitosoModal({
  modalFinTurno,
  onNuevoTurno,
  onCerrarSesion,
}: FinTurnoExitosoModalProps) {
  if (!modalFinTurno) return null;

  return (
    <div
      id="modal-fin-turno-overlay"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        id="modal-fin-turno-card"
        className="w-full max-w-sm bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 flex flex-col gap-3 shadow-2xl text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
          <CheckCircle2 size={26} />
        </div>

        <h3 className="font-black text-base text-slate-100">
          ¡Turno Finalizado con Éxito!
        </h3>

        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs text-slate-300 flex flex-col gap-1.5 text-left">
          <div className="flex justify-between">
            <span className="text-slate-500">Cliente / Sede:</span>
            <span className="font-bold text-slate-200">
              {modalFinTurno.cliente || "Directo"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Duración:</span>
            <span className="font-bold text-slate-200">
              {(modalFinTurno.duracionMin / 60).toFixed(1)} horas ({modalFinTurno.duracionMin} min)
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Entregas completadas:</span>
            <span className="font-bold text-emerald-400">
              {modalFinTurno.entregasTotal} pedidos
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            id="btn-quedarse-en-app"
            onClick={onNuevoTurno}
            className="py-3 rounded-xl border border-slate-700 text-slate-300 font-semibold text-xs hover:bg-slate-800"
          >
            Nuevo turno
          </button>
          <button
            type="button"
            id="btn-salir-despues-de-turno"
            onClick={onCerrarSesion}
            className="py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs shadow-lg shadow-blue-600/30"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}

// 5. Modal de Captura Obligatoria de Voucher de Datáfono al Entregar
interface VoucherDatafonoModalProps {
  pedido: Pedido | null;
  abierto: boolean;
  fotoVoucher: string | null;
  guardando: boolean;
  error: string;
  onTomarFoto: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onEliminarFoto: () => void;
  onConfirmar: () => void;
  onCerrar: () => void;
}

export function VoucherDatafonoModal({
  pedido,
  abierto,
  fotoVoucher,
  guardando,
  error,
  onTomarFoto,
  onEliminarFoto,
  onConfirmar,
  onCerrar,
}: VoucherDatafonoModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!abierto || !pedido) return null;

  return (
    <div
      id="modal-voucher-datafono-overlay"
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
      onClick={onCerrar}
    >
      <div
        id="modal-voucher-datafono-card"
        className="w-full max-w-md bg-slate-900 border border-emerald-500/50 rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-3 shadow-2xl relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />

        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <CreditCard size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-100">
                Comprobante de Datáfono Requerido
              </h3>
              <p className="text-[11px] text-emerald-300 font-medium">
                Paso final para marcar entrega finalizada
              </p>
            </div>
          </div>

          <button
            type="button"
            id="close-voucher-modal-btn"
            onClick={onCerrar}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        {/* Info del Pedido */}
        <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">
            Destino del pedido:
          </span>
          <span className="text-xs sm:text-sm font-bold text-slate-200 leading-snug">
            {pedido.destino}
          </span>
          {pedido.cliente && (
            <span className="text-[11px] text-blue-400 font-medium">
              Sede: {pedido.cliente}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Para finalizar esta entrega cobrada con <strong>datáfono</strong>, por favor toma o adjunta la fotografía del <strong>voucher o recibo físico impreso</strong>.
        </p>

        {/* Input Oculto de Foto */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onTomarFoto}
          className="hidden"
          id="voucher-datafono-input-file"
        />

        {/* Foto Preview / Botón de captura */}
        {fotoVoucher ? (
          <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-2xl border border-emerald-500/40">
            <img
              src={fotoVoucher}
              alt="Voucher de Datáfono"
              className="w-16 h-16 rounded-xl object-cover border border-emerald-500/50"
            />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <Check size={14} /> Voucher capturado
              </span>
              <div className="flex gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
                >
                  Repetir foto
                </button>
                <button
                  type="button"
                  onClick={onEliminarFoto}
                  className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            id="btn-abrir-camara-voucher"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-4 rounded-2xl bg-emerald-600/20 border-2 border-dashed border-emerald-500/50 hover:bg-emerald-600/30 text-emerald-300 font-bold text-xs sm:text-sm flex flex-col items-center justify-center gap-1.5 active:scale-[0.99] transition-all"
          >
            <Camera size={22} className="text-emerald-400" />
            <span>Tomar foto del Voucher de Datáfono</span>
            <span className="text-[10.5px] font-normal text-emerald-300/80">
              (Abre la cámara en vivo del dispositivo)
            </span>
          </button>
        )}

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 p-2.5 rounded-xl text-rose-300 text-xs flex items-center gap-1.5">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Acciones */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            className="py-3 px-3 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs hover:bg-slate-800 disabled:opacity-50"
          >
            Cancelar
          </button>

          <button
            type="button"
            id="btn-confirmar-entrega-voucher"
            onClick={onConfirmar}
            disabled={!fotoVoucher || guardando}
            className="py-3 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 size={16} />
            <span>{guardando ? "Guardando..." : "Confirmar Entrega"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

