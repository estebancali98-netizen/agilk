import React from "react";
import { LogOut, MapPin, Building2, User } from "lucide-react";
import { Logo } from "../Common";

interface MensajeroHeaderProps {
  nombre: string;
  turnoActivo: boolean;
  cliente?: string;
  onLogoutClick: () => void;
}

export function MensajeroHeader({
  nombre,
  turnoActivo,
  cliente,
  onLogoutClick,
}: MensajeroHeaderProps) {
  return (
    <header
      id="mensajero-header"
      className="w-full bg-slate-900/95 backdrop-blur-md sticky top-0 z-40 border-b border-slate-800/80 px-4 py-3 -mx-3 -mt-3 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:border flex items-center justify-between transition-all"
    >
      {/* Brand & Messenger Info */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md ring-2 ring-slate-800">
            {nombre.charAt(0).toUpperCase()}
          </div>
          <span
            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-900 ${
              turnoActivo ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
            }`}
            title={turnoActivo ? "En turno activo" : "Fuera de turno"}
          />
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-100 text-sm truncate max-w-[140px] sm:max-w-[200px]">
              {nombre}
            </span>
            <span
              className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wide ${
                turnoActivo
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : "bg-slate-800 text-slate-400 border border-slate-700"
              }`}
            >
              {turnoActivo ? "En Turno" : "Inactivo"}
            </span>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-slate-400 truncate">
            {turnoActivo ? (
              <>
                <Building2 size={11} className="text-blue-400 shrink-0" />
                <span className="truncate text-blue-300 font-medium">
                  {cliente || "Directo"}
                </span>
              </>
            ) : (
              <span>Sin turno aperturado</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          id="mensajero-logout-btn"
          type="button"
          onClick={onLogoutClick}
          className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 active:scale-95 transition-all border border-slate-800 flex items-center gap-1.5 text-xs font-semibold"
          title="Cerrar sesión"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
    </header>
  );
}
