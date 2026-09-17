import React from "react";
import { Package, Navigation, CheckCircle2, Clock } from "lucide-react";

interface MetricasBarProps {
  totalPedidos: number;
  activosCount: number;
  entregadosCount: number;
  tiempoPromedioMin: number;
}

export function MetricasBar({
  totalPedidos,
  activosCount,
  entregadosCount,
  tiempoPromedioMin,
}: MetricasBarProps) {
  return (
    <div
      id="mensajero-metricas-grid"
      className="w-full grid grid-cols-4 gap-2"
    >
      {/* Total */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-sm">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
          Total
        </span>
        <span className="text-base sm:text-lg font-black text-slate-100">
          {totalPedidos}
        </span>
      </div>

      {/* En Ruta */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-sm">
        <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wide">
          En Ruta
        </span>
        <span className="text-base sm:text-lg font-black text-blue-300">
          {activosCount}
        </span>
      </div>

      {/* Entregados */}
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-sm">
        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">
          Entregas
        </span>
        <span className="text-base sm:text-lg font-black text-emerald-300">
          {entregadosCount}
        </span>
      </div>

      {/* Promedio */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-sm">
        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
          Promedio
        </span>
        <span className="text-sm sm:text-base font-black text-amber-300">
          {tiempoPromedioMin > 0 ? `${tiempoPromedioMin}m` : "-"}
        </span>
      </div>
    </div>
  );
}
