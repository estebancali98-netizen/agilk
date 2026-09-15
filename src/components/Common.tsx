import React from "react";
import { ArrowUpRight, Banknote, CreditCard, Smartphone } from "lucide-react";

export const TOKENS = {
  blue: "#123E8F",
  blueDeep: "#0A2861",
  ink: "#111827",
  paper: "#F3F5F9",
  card: "#FFFFFF",
  line: "#E1E6EF",
  amber: "#B4650B",
  amberBg: "#FDF1E1",
  green: "#166534",
  greenBg: "#E7F5EC",
  red: "#B91C1C",
  redBg: "#FEE2E2",
  muted: "#6B7280",
};

export const METODOS = [
  { id: "efectivo", label: "Efectivo", icon: Banknote },
  { id: "datafono", label: "Datáfono", icon: CreditCard },
  { id: "transferencia", label: "Transferencia", icon: Smartphone },
];

export const OBSERVACIONES = [
  "Varado",
  "Esperando al cliente",
  "Cliente no responde",
  "Dejado en portería",
];

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <div id="agilk-logo-container" className="flex items-center gap-2">
      <div className="bg-[#123E8F]/10 p-1.5 rounded-lg flex items-center justify-center">
        <ArrowUpRight size={size} color={TOKENS.blue} strokeWidth={3} />
      </div>
      <span
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          fontSize: size * 0.75,
          color: TOKENS.blueDeep,
          letterSpacing: "-0.02em",
        }}
      >
        AGILK
      </span>
    </div>
  );
}

export function StatusPill({ estado }: { estado: "entregado" | "saliendo" | string }) {
  const isEntregado = estado === "entregado";
  return (
    <span
      id={`status-pill-${estado}`}
      style={{
        fontFamily: "'Inter', sans-serif",
        fontSize: 12,
        fontWeight: 600,
        padding: "4px 10px",
        borderRadius: 999,
        color: isEntregado ? TOKENS.green : TOKENS.amber,
        background: isEntregado ? TOKENS.greenBg : TOKENS.amberBg,
        whiteSpace: "nowrap",
      }}
    >
      {isEntregado ? "Entregado" : "Saliendo"}
    </span>
  );
}

export function Metric({ label, valor }: { label: string; valor: string | number }) {
  return (
    <div>
      <div
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          fontSize: 16,
          color: TOKENS.blueDeep,
        }}
      >
        {valor}
      </div>
      <div
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 11,
          color: TOKENS.muted,
        }}
      >
        {label}
      </div>
    </div>
  );
}

export function tiempoDesde(ts?: number | null): string {
  if (!ts) return "sin registro";
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return "justo ahora";
  if (min < 60) return `hace ${min} min`;
  return `hace ${Math.round(min / 60)} h`;
}

export function moneda(n: number): string {
  return n.toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });
}

// Estilos compartidos
export const shellStyle: React.CSSProperties = {
  minHeight: "100vh",
  background: TOKENS.paper,
  display: "flex",
  justifyContent: "center",
  padding: "24px 12px",
  fontFamily: "'Inter', sans-serif",
};

export const phoneStyle: React.CSSProperties = {
  width: 380,
  maxWidth: "100%",
  background: "#fff",
  borderRadius: 22,
  padding: 20,
  boxShadow: "0 1px 3px rgba(16,24,40,0.05), 0 10px 25px rgba(16,24,40,0.08)",
  display: "flex",
  flexDirection: "column",
};

export const inputStyle: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 14,
  padding: "10px 12px",
  borderRadius: 10,
  border: `1px solid ${TOKENS.line}`,
  outline: "none",
  color: TOKENS.ink,
  backgroundColor: "#FFFFFF",
  width: "100%",
  boxSizing: "border-box",
};

export const primaryBtn: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontWeight: 600,
  fontSize: 14,
  padding: "11px 14px",
  borderRadius: 10,
  border: "none",
  background: TOKENS.blue,
  color: "#fff",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "background 0.15s ease",
};

export const primaryBtnSm: React.CSSProperties = {
  ...primaryBtn,
  padding: "8px 14px",
  fontSize: 13,
};

export const ghostBtnOnDark: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontWeight: 600,
  fontSize: 13,
  padding: "8px 14px",
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.35)",
  background: "transparent",
  color: "#fff",
  cursor: "pointer",
};

export const iconBtn: React.CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  color: TOKENS.muted,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 6,
  borderRadius: 8,
};

export const listBtn: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 13,
  fontWeight: 500,
  padding: "10px 12px",
  borderRadius: 10,
  border: `1px solid ${TOKENS.line}`,
  background: "#fff",
  color: TOKENS.ink,
  cursor: "pointer",
  textAlign: "left",
  width: "100%",
};

export const dashedBtn: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 13,
  padding: "10px 12px",
  borderRadius: 10,
  border: `1.5px dashed ${TOKENS.line}`,
  background: "#fff",
  color: TOKENS.muted,
  cursor: "pointer",
  width: "fit-content",
  display: "flex",
  alignItems: "center",
};

export const metodoBtn: React.CSSProperties = {
  flex: 1,
  fontFamily: "'Inter', sans-serif",
  fontSize: 12,
  fontWeight: 600,
  padding: "8px 4px",
  borderRadius: 10,
  border: `1px solid ${TOKENS.line}`,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  whiteSpace: "nowrap",
};

export const cardStyle: React.CSSProperties = {
  background: TOKENS.card,
  border: `1px solid ${TOKENS.line}`,
  borderRadius: 12,
  padding: 12,
};

export const cardTitle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontFamily: "'Space Grotesk', sans-serif",
  fontWeight: 600,
  fontSize: 14,
  color: TOKENS.ink,
};

export const metaRow: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 11.5,
  color: TOKENS.muted,
  marginTop: 4,
  display: "flex",
  alignItems: "center",
  gap: 4,
};

export const emptyStyle: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 13,
  color: TOKENS.muted,
  textAlign: "center",
  padding: "28px 0",
};

export const successBanner: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 12.5,
  fontWeight: 600,
  color: TOKENS.green,
  background: TOKENS.greenBg,
  borderRadius: 10,
  padding: "8px 12px",
};

export const fotoRemoveBtn: React.CSSProperties = {
  position: "absolute",
  top: -6,
  right: -6,
  background: TOKENS.ink,
  color: "#fff",
  border: "none",
  borderRadius: 999,
  width: 20,
  height: 20,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

export const observacionChip: React.CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontSize: 11.5,
  fontWeight: 600,
  color: TOKENS.amber,
  background: TOKENS.amberBg,
  borderRadius: 8,
  padding: "5px 8px",
  marginTop: 10,
  display: "inline-flex",
  alignItems: "center",
};

export const tabsRow: React.CSSProperties = {
  display: "flex",
  gap: 14,
  marginTop: 18,
  borderBottom: `1px solid ${TOKENS.line}`,
  overflowX: "auto",
  whiteSpace: "nowrap",
};

export function tabBtn(activo: boolean): React.CSSProperties {
  return {
    background: "none",
    border: "none",
    cursor: "pointer",
    fontFamily: "'Inter', sans-serif",
    fontSize: 13,
    fontWeight: 600,
    padding: "8px 4px",
    flexShrink: 0,
    color: activo ? TOKENS.blueDeep : TOKENS.muted,
    borderBottom: activo ? `2px solid ${TOKENS.blue}` : "2px solid transparent",
  };
}

export function obsBtn(activo: boolean): React.CSSProperties {
  return {
    fontFamily: "'Inter', sans-serif",
    fontSize: 11,
    fontWeight: 600,
    padding: "6px 9px",
    borderRadius: 8,
    border: `1px solid ${activo ? TOKENS.amber : TOKENS.line}`,
    background: activo ? TOKENS.amberBg : "#fff",
    color: activo ? TOKENS.amber : TOKENS.muted,
    cursor: "pointer",
  };
}
