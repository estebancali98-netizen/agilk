import React, { useState } from "react";
import { ArrowUpRight, Banknote, CreditCard, Smartphone, ShieldCheck, Scale, X, Lock } from "lucide-react";

export const AUTOR_INFO = {
  nombre: "Juan Esteban Rodríguez Ariza",
  ciudad: "Cali",
  pais: "Colombia",
  year: "2026",
  copyright: "© Juan Esteban Rodríguez Ariza · Cali, Colombia. Todos los derechos reservados.",
  declaracion:
    "Obra intelectual y plataforma de software desarrollada y protegida bajo la legislación de derechos de autor (Ley 23 de 1982 de la República de Colombia y Decisión 351 de la Comisión del Acuerdo de Cartagena - Régimen Común sobre Derecho de Autor y Derechos Conexos). Queda terminantemente prohibida la reproducción total o parcial, plagio, duplicación, ingeniería inversa, alteración, distribución o explotación no autorizada sin el consentimiento expreso y por escrito del autor titular.",
};

export function CopyrightFooter({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  const [mostrarModalLegal, setMostrarModalLegal] = useState(false);

  return (
    <>
      <footer
        id="agilk-copyright-footer"
        style={{
          width: "100%",
          padding: compact ? "10px 8px" : "14px 10px 10px 10px",
          marginTop: "auto",
          textAlign: "center",
          borderTop: dark ? "1px solid rgba(255,255,255,0.08)" : `1px solid ${TOKENS.line}`,
          color: dark ? "#94A3B8" : TOKENS.muted,
          fontSize: 11,
          fontFamily: "'Inter', sans-serif",
          lineHeight: 1.45,
          userSelect: "none",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            fontWeight: 700,
            color: dark ? "#F8FAFC" : TOKENS.blueDeep,
            fontSize: compact ? 10.5 : 11.5,
          }}
        >
          <ShieldCheck size={13} color={dark ? "#38BDF8" : TOKENS.blue} />
          <span>© Juan Esteban Rodríguez Ariza · Cali, Colombia</span>
        </div>

        {!compact && (
          <div style={{ fontSize: 10, marginTop: 3, opacity: 0.85, color: dark ? "#94A3B8" : "#4B5563" }}>
            Todos los derechos reservados · Software registrado contra robo o plagio
          </div>
        )}

        <div style={{ marginTop: 4 }}>
          <button
            type="button"
            onClick={() => setMostrarModalLegal(true)}
            id="btn-ver-derechos-autor"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontSize: 9.5,
              fontWeight: 600,
              color: dark ? "#38BDF8" : TOKENS.blue,
              textDecoration: "underline",
              padding: "2px 4px",
            }}
          >
            Aviso legal de derechos de autor y titularidad
          </button>
        </div>
      </footer>

      {/* Modal de Advertencia Legal y Derechos de Autor */}
      {mostrarModalLegal && (
        <div
          id="modal-derechos-autor-overlay"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            id="modal-derechos-autor-content"
            style={{
              ...cardStyle,
              maxWidth: 420,
              width: "100%",
              backgroundColor: "#fff",
              borderRadius: 16,
              padding: 22,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ backgroundColor: "#EFF6FF", padding: 8, borderRadius: 10 }}>
                  <Scale size={20} color={TOKENS.blue} />
                </div>
                <div>
                  <h3
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontWeight: 700,
                      fontSize: 16,
                      color: TOKENS.blueDeep,
                      margin: 0,
                    }}
                  >
                    Derechos de Autor
                  </h3>
                  <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 500 }}>
                    Propiedad Intelectual y Titularidad
                  </span>
                </div>
              </div>
              <button
                id="btn-cerrar-aviso-derechos"
                onClick={() => setMostrarModalLegal(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: TOKENS.muted, padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: "#F8FAFC",
                border: `1px solid ${TOKENS.line}`,
                borderRadius: 10,
                padding: "12px 14px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 6 }}>
                <Lock size={13} color={TOKENS.blue} />
                <span>Titular y Desarrollador:</span>
              </div>
              <div style={{ fontSize: 13, fontWeight: 800, color: TOKENS.blueDeep }}>
                {AUTOR_INFO.nombre}
              </div>
              <div style={{ fontSize: 11.5, color: TOKENS.muted }}>
                📍 {AUTOR_INFO.ciudad}, {AUTOR_INFO.pais}
              </div>
            </div>

            <div
              style={{
                fontSize: 11.5,
                lineHeight: 1.55,
                color: "#374151",
                textAlign: "justify",
                backgroundColor: "#FEF2F2",
                border: "1px solid #FEE2E2",
                borderRadius: 8,
                padding: 10,
              }}
            >
              <div style={{ fontWeight: 700, color: TOKENS.red, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
                <ShieldCheck size={14} color={TOKENS.red} />
                <span>Protección Legal Contra Plagio y Duplicación</span>
              </div>
              {AUTOR_INFO.declaracion}
            </div>

            <div style={{ fontSize: 10.5, color: TOKENS.muted, textAlign: "center" }}>
              Código de Software AGILK / Ágil-K Logística · Registro y autoría de Juan Esteban Rodríguez Ariza.
            </div>

            <button
              type="button"
              onClick={() => setMostrarModalLegal(false)}
              style={{
                ...primaryBtn,
                padding: "10px",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              Entendido y Aceptado
            </button>
          </div>
        </div>
      )}
    </>
  );
}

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
  width: "100%",
  background: "#F1F5F9",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-start",
  padding: "20px 16px 36px 16px",
  fontFamily: "'Inter', sans-serif",
  boxSizing: "border-box",
};

export const phoneStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 480,
  background: "#FFFFFF",
  borderRadius: 20,
  padding: "24px 22px",
  boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 10px 25px -5px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04)",
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
};

export const dashboardCardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 1160,
  background: "#FFFFFF",
  borderRadius: 22,
  padding: "24px 28px",
  boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 10px 25px -5px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04)",
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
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
