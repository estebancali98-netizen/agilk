import React, { useState, useEffect } from "react";
import {
  Camera,
  Trash2,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  Sparkles,
  Shield,
  X,
  Database,
  Calendar,
  Layers,
} from "lucide-react";
import { ConfiguracionFotos } from "../types";
import {
  leerConfiguracionFotos,
  guardarConfiguracionFotos,
  purgarFotografiasAntiguas,
  purgarTodasLasFotografias,
  obtenerEstadisticasAlmacenamientoFotos,
} from "../services/storage";
import { TOKENS, primaryBtnSm, dashedBtn, iconBtn } from "./Common";

interface AdminFotosModalProps {
  abierto: boolean;
  onCerrar: () => void;
  onLimpiezaEjecutada?: () => void;
}

export function AdminFotosModal({
  abierto,
  onCerrar,
  onLimpiezaEjecutada,
}: AdminFotosModalProps) {
  const [config, setConfig] = useState<ConfiguracionFotos>({
    autoLimpiezaSemanal: true,
    diasRetencion: 7,
    exigirFotoTurno: false,
    ultimaLimpiezaTs: undefined,
  });
  const [stats, setStats] = useState<{
    totalFotos: number;
    fotosTurnos: number;
    fotosEntregas: number;
    fotosPedidos: number;
    tamanoAproxKb: number;
  }>({
    totalFotos: 0,
    fotosTurnos: 0,
    fotosEntregas: 0,
    fotosPedidos: 0,
    tamanoAproxKb: 0,
  });

  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [ejecutandoPurga, setEjecutandoPurga] = useState(false);
  const [resultadoPurga, setResultadoPurga] = useState<string | null>(null);

  async function cargarDatos() {
    setCargando(true);
    try {
      const [cfg, st] = await Promise.all([
        leerConfiguracionFotos(),
        obtenerEstadisticasAlmacenamientoFotos(),
      ]);
      setConfig(cfg);
      setStats(st);
    } catch (err) {
      console.error("Error cargando configuración de fotos:", err);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    if (abierto) {
      cargarDatos();
      setResultadoPurga(null);
    }
  }, [abierto]);

  async function guardarCambios(nuevaConfig: ConfiguracionFotos) {
    setGuardando(true);
    try {
      await guardarConfiguracionFotos(nuevaConfig);
      setConfig(nuevaConfig);
    } catch (err) {
      console.error("Error al guardar configuración:", err);
    } finally {
      setGuardando(false);
    }
  }

  async function ejecutarPurgaSemanal() {
    if (!confirm(`¿Confirmas eliminar todas las fotografías de más de ${config.diasRetencion} días? Los registros de turnos, horas y pedidos se conservarán intactos.`)) {
      return;
    }
    setEjecutandoPurga(true);
    setResultadoPurga(null);
    try {
      const res = await purgarFotografiasAntiguas(config.diasRetencion);
      await cargarDatos();
      setResultadoPurga(
        `✅ Limpieza completada: Se eliminaron ${res.totalFotosEliminadas} fotografías antiguas (${res.turnosLimpiados} de turnos, ${res.entregasLimpiadas} de entregas, ${res.pedidosLimpiados} de pedidos). ¡Espacio liberado con éxito!`
      );
      if (onLimpiezaEjecutada) onLimpiezaEjecutada();
    } catch (err) {
      console.error("Error al purgar fotos:", err);
      setResultadoPurga("❌ Ocurrió un error al ejecutar la limpieza.");
    } finally {
      setEjecutandoPurga(false);
    }
  }

  async function ejecutarPurgaTotal() {
    if (!confirm("⚠️ ¿Estás seguro de vaciar TODAS las fotografías históricas? Esto liberará el máximo de espacio en Firestore. Los datos numéricos de entregas, turnos y cobros no se perderán.")) {
      return;
    }
    setEjecutandoPurga(true);
    setResultadoPurga(null);
    try {
      const res = await purgarTodasLasFotografias();
      await cargarDatos();
      setResultadoPurga(
        `✅ Vaciado completo: Se eliminaron ${res.totalFotosEliminadas} fotografías de la base de datos.`
      );
      if (onLimpiezaEjecutada) onLimpiezaEjecutada();
    } catch (err) {
      console.error("Error al purgar todas las fotos:", err);
      setResultadoPurga("❌ Ocurrió un error al vaciar las fotografías.");
    } finally {
      setEjecutandoPurga(false);
    }
  }

  if (!abierto) return null;

  const tamanoMb = (stats.tamanoAproxKb / 1024).toFixed(2);

  return (
    <div
      id="modal-admin-fotos-backdrop"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 9999,
      }}
    >
      <div
        id="modal-admin-fotos-card"
        style={{
          background: "#fff",
          borderRadius: 20,
          padding: 24,
          width: "100%",
          maxWidth: 580,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                background: "#EFF6FF",
                padding: 10,
                borderRadius: 12,
                color: TOKENS.blue,
                border: "1px solid #DBEAFE",
              }}
            >
              <HardDrive size={22} />
            </div>
            <div>
              <h3
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 17,
                  fontWeight: 700,
                  color: TOKENS.ink,
                  margin: 0,
                }}
              >
                Almacenamiento y Limpieza de Fotos
              </h3>
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 12,
                  color: TOKENS.muted,
                  margin: "2px 0 0",
                }}
              >
                Control de consumo de espacio en Firestore y purga semanal de registros fotográficos
              </p>
            </div>
          </div>
          <button
            id="cerrar-modal-fotos-btn"
            onClick={onCerrar}
            style={{ ...iconBtn, color: TOKENS.muted }}
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Notificación o alerta de resultado */}
        {resultadoPurga && (
          <div
            id="banner-resultado-purga"
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              fontSize: 12.5,
              fontWeight: 500,
              background: resultadoPurga.startsWith("✅") ? "#ECFDF5" : "#FEF2F2",
              color: resultadoPurga.startsWith("✅") ? "#065F46" : "#991B1B",
              border: `1px solid ${resultadoPurga.startsWith("✅") ? "#A7F3D0" : "#FECACA"}`,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>{resultadoPurga}</span>
          </div>
        )}

        {/* Métricas de Uso de Almacenamiento */}
        <div
          id="stats-fotos-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: 10,
            background: "#F8FAFC",
            padding: 14,
            borderRadius: 14,
            border: `1px solid ${TOKENS.line}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 500 }}>Total Fotos</span>
            <strong style={{ fontSize: 18, color: TOKENS.ink, fontFamily: "'Space Grotesk', sans-serif" }}>
              {stats.totalFotos}
            </strong>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 500 }}>Fotos de Turnos</span>
            <strong style={{ fontSize: 18, color: TOKENS.blue, fontFamily: "'Space Grotesk', sans-serif" }}>
              {stats.fotosTurnos}
            </strong>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 500 }}>Fotos de Entregas</span>
            <strong style={{ fontSize: 18, color: "#10B981", fontFamily: "'Space Grotesk', sans-serif" }}>
              {stats.fotosEntregas + stats.fotosPedidos}
            </strong>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 500 }}>Espacio Aprox.</span>
            <strong style={{ fontSize: 18, color: "#D97706", fontFamily: "'Space Grotesk', sans-serif" }}>
              {stats.tamanoAproxKb > 1024 ? `${tamanoMb} MB` : `${stats.tamanoAproxKb} KB`}
            </strong>
          </div>
        </div>

        {/* Configuración de Autolimpieza Semanal */}
        <div
          id="config-autolimpieza-box"
          style={{
            background: "#fff",
            borderRadius: 14,
            padding: 16,
            border: `1px solid ${TOKENS.line}`,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Sparkles size={16} color={TOKENS.blue} />
              <strong style={{ fontSize: 13.5, color: TOKENS.ink }}>
                Autolimpieza Semanal de Fotos
              </strong>
            </div>
            <label style={{ display: "flex", alignItems: "center", cursor: "pointer", gap: 8 }}>
              <input
                id="toggle-auto-limpieza"
                type="checkbox"
                checked={config.autoLimpiezaSemanal}
                onChange={(e) => {
                  const nueva = { ...config, autoLimpiezaSemanal: e.target.checked };
                  guardarCambios(nueva);
                }}
                style={{ width: 18, height: 18, accentColor: TOKENS.blue, cursor: "pointer" }}
              />
              <span style={{ fontSize: 12.5, fontWeight: 600, color: config.autoLimpiezaSemanal ? TOKENS.blue : TOKENS.muted }}>
                {config.autoLimpiezaSemanal ? "Activa" : "Desactivada"}
              </span>
            </label>
          </div>

          <p style={{ fontSize: 12, color: TOKENS.muted, margin: 0, lineHeight: 1.4 }}>
            Cuando está activa, el sistema elimina automáticamente los registros de fotos que tengan más de la cantidad de días configurada, evitando que Firestore o la memoria se saturen.
          </p>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: TOKENS.ink }}>
              Conservar fotos durante:
            </div>
            <select
              id="select-dias-retencion"
              value={config.diasRetencion}
              onChange={(e) => {
                const dias = Number(e.target.value);
                const nueva = { ...config, diasRetencion: dias };
                guardarCambios(nueva);
              }}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.line}`,
                fontSize: 12.5,
                fontWeight: 600,
                color: TOKENS.ink,
                background: "#F8FAFC",
                cursor: "pointer",
              }}
            >
              <option value={3}>3 días</option>
              <option value={7}>7 días (Semanal - Recomendado)</option>
              <option value={14}>14 días (Quincenal)</option>
              <option value={30}>30 días (Mensual)</option>
            </select>
          </div>

          {config.ultimaLimpiezaTs && (
            <div style={{ fontSize: 11, color: TOKENS.muted, display: "flex", alignItems: "center", gap: 4 }}>
              <Clock size={12} />
              Última limpieza ejecutada: {new Date(config.ultimaLimpiezaTs).toLocaleString()}
            </div>
          )}
        </div>

        {/* Política de Fotografía al Iniciar Turno */}
        <div
          id="config-politica-foto-box"
          style={{
            background: "#fff",
            borderRadius: 14,
            padding: 16,
            border: `1px solid ${TOKENS.line}`,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Camera size={16} color={TOKENS.blue} />
              <strong style={{ fontSize: 13.5, color: TOKENS.ink }}>
                Exigir fotografía al iniciar turno
              </strong>
            </div>
            <label style={{ display: "flex", alignItems: "center", cursor: "pointer", gap: 8 }}>
              <input
                id="toggle-exigir-foto-turno"
                type="checkbox"
                checked={config.exigirFotoTurno}
                onChange={(e) => {
                  const nueva = { ...config, exigirFotoTurno: e.target.checked };
                  guardarCambios(nueva);
                }}
                style={{ width: 18, height: 18, accentColor: TOKENS.blue, cursor: "pointer" }}
              />
              <span style={{ fontSize: 12.5, fontWeight: 600, color: config.exigirFotoTurno ? TOKENS.blue : TOKENS.muted }}>
                {config.exigirFotoTurno ? "Obligatoria" : "Opcional"}
              </span>
            </label>
          </div>
          <p style={{ fontSize: 12, color: TOKENS.muted, margin: 0 }}>
            {config.exigirFotoTurno
              ? "Los mensajeros deben tomar obligatoriamente una foto de su punto de salida para iniciar turno."
              : "La foto de inicio de turno es opcional para ahorrar almacenamiento. Los mensajeros pueden iniciar turno directamente."}
          </p>
        </div>

        {/* Acciones de Limpieza Manual Inmediata */}
        <div
          id="acciones-limpieza-manual"
          style={{
            background: "#FFFBEB",
            borderRadius: 14,
            padding: 16,
            border: "1px solid #FDE68A",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#92400E" }}>
            <AlertTriangle size={16} />
            <strong style={{ fontSize: 13 }}>Acciones de Limpieza Inmediata</strong>
          </div>
          <p style={{ fontSize: 11.5, color: "#92400E", margin: 0, lineHeight: 1.4 }}>
            💡 <strong>Tranquilidad:</strong> Limpiar las fotos no borra turnos, clientes, tarifas, horas ni cobros. Todos los números y reportes permanecen intactos.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
            <button
              id="btn-purgar-fotos-antiguas"
              type="button"
              disabled={ejecutandoPurga || stats.totalFotos === 0}
              onClick={ejecutarPurgaSemanal}
              style={{
                ...primaryBtnSm,
                background: "#D97706",
                borderColor: "#D97706",
                color: "#fff",
                opacity: ejecutandoPurga || stats.totalFotos === 0 ? 0.6 : 1,
              }}
            >
              <Trash2 size={13} style={{ marginRight: 5 }} />
              {ejecutandoPurga ? "Limpiando…" : `Limpiar fotos > ${config.diasRetencion} días`}
            </button>
            <button
              id="btn-purgar-todas-fotos"
              type="button"
              disabled={ejecutandoPurga || stats.totalFotos === 0}
              onClick={ejecutarPurgaTotal}
              style={{
                ...dashedBtn,
                color: "#DC2626",
                borderColor: "#FECACA",
                background: "#fff",
                fontSize: 12,
                opacity: ejecutandoPurga || stats.totalFotos === 0 ? 0.6 : 1,
              }}
            >
              <Trash2 size={13} style={{ marginRight: 5 }} />
              Vaciar todas las fotos
            </button>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
          <button
            id="cerrar-modal-fotos-footer-btn"
            onClick={onCerrar}
            style={{ ...primaryBtnSm, padding: "8px 18px", fontSize: 13 }}
          >
            Listo / Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
