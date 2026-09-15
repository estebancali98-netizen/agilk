import React, { useState, useEffect } from "react";
import { Trash2, ShieldAlert, CheckCircle2, Clock, MapPin, X, AlertTriangle } from "lucide-react";
import { 
  leerLista, 
  guardarLista, 
  guardarTurnoActivo,
  suscribirListaAppData,
  suscribirTurnosActivosTodos,
  leerPerfil,
  agregarTurno,
  eliminarMensajero
} from "../services/storage";
import { 
  TOKENS, 
  tiempoDesde, 
  cardStyle, 
  primaryBtnSm, 
  iconBtn, 
  dashedBtn 
} from "./Common";
import { Pedido, TurnoActivoState, TurnoRegistro, UbicacionCoords, EntregaRegistro } from "../types";

export function AdminActividadMonitoreo() {
  const [mensajeros, setMensajeros] = useState<{usuario: string}[]>([]);
  const [turnosActivos, setTurnosActivos] = useState<{ usuario: string; turno: TurnoActivoState }[]>([]);
  const [pedidosEnVivo, setPedidosEnVivo] = useState<Record<string, Pedido[]>>({});
  const [mensajeroSeleccionado, setMensajeroSeleccionado] = useState<string | null>(null);
  
  useEffect(() => {
    cargarMensajeros();
    const unsub = suscribirTurnosActivosTodos((lista) => {
      setTurnosActivos(lista);
    });
    return () => unsub();
  }, []);

  async function cargarMensajeros() {
    const lista = await leerLista<string>("agilk-mensajeros");
    setMensajeros(lista.map(u => ({ usuario: u })));
  }

  useEffect(() => {
    if (!mensajeroSeleccionado) return;
    const unsub = suscribirListaAppData<Pedido>(
      `agilk-pedidos-locales:${mensajeroSeleccionado}`,
      (lista) => {
        setPedidosEnVivo(prev => ({
          ...prev,
          [mensajeroSeleccionado]: lista
        }));
      }
    );
    return () => unsub();
  }, [mensajeroSeleccionado]);

  async function forzarCierreTurno(usuario: string) {
    if (!confirm(`¿Estás seguro de forzar el cierre de turno para ${usuario}?`)) return;
    
    const turno = turnosActivos.find(t => t.usuario === usuario)?.turno;
    if (turno) {
      const duracionMin = Math.round((Date.now() - turno.inicio) / 60000);
      await agregarTurno(usuario, {
        cliente: turno.cliente,
        inicio: turno.inicio,
        fin: Date.now(),
        duracionMin,
        fotoPunto: turno.fotoPunto,
        fecha: new Date().toISOString(),
      });
      await guardarTurnoActivo(usuario, null, null);
    }
  }

  async function eliminarPedido(usuario: string, idPedido: number) {
    if (!confirm(`¿Estás seguro de eliminar el pedido #${idPedido} de ${usuario}?`)) return;
    
    const pedidosActuales = pedidosEnVivo[usuario] || [];
    const nuevos = pedidosActuales.filter(p => p.id !== idPedido);
    await guardarLista(`agilk-pedidos-locales:${usuario}`, nuevos);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 14 }}>
      <div style={{ ...cardStyle, background: "#FAFBFD", border: "1px solid #E2E8F0" }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: TOKENS.ink, marginBottom: 16, fontFamily: "'Space Grotesk', sans-serif" }}>
          Panel de Control y Monitoreo de Actividad
        </h3>
        <p style={{ fontSize: 13, color: TOKENS.muted, marginBottom: 16 }}>
          Selecciona un mensajero para ver su estado actual, pedidos en curso, y forzar cierres o eliminar registros conflictivos.
        </p>

        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 8 }}>
          {mensajeros.map(m => {
            const activo = turnosActivos.some(t => t.usuario === m.usuario);
            const isSelected = mensajeroSeleccionado === m.usuario;
            return (
              <button
                key={m.usuario}
                onClick={() => setMensajeroSeleccionado(m.usuario)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 20,
                  fontSize: 13,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  border: isSelected ? `2px solid ${TOKENS.blue}` : `1px solid ${TOKENS.line}`,
                  background: isSelected ? "#EFF6FF" : "#fff",
                  color: isSelected ? TOKENS.blueDeep : TOKENS.ink,
                  display: "flex",
                  alignItems: "center",
                  gap: 6
                }}
              >
                <div style={{ 
                  width: 8, 
                  height: 8, 
                  borderRadius: "50%", 
                  background: activo ? TOKENS.green : TOKENS.muted 
                }} />
                @{m.usuario}
              </button>
            );
          })}
        </div>
      </div>

      {mensajeroSeleccionado && (
        <div style={{ ...cardStyle }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
            <div>
              <h4 style={{ fontSize: 15, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 6 }}>
                Actividad de @{mensajeroSeleccionado}
              </h4>
              {turnosActivos.some(t => t.usuario === mensajeroSeleccionado) ? (
                <div style={{ display: "inline-block", background: "#DCFCE7", color: "#15803D", padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 700, marginTop: 4 }}>
                  EN TURNO ACTIVO
                </div>
              ) : (
                <div style={{ display: "inline-block", background: "#F1F5F9", color: TOKENS.muted, padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 600, marginTop: 4 }}>
                  FUERA DE SERVICIO
                </div>
              )}
            </div>

            {turnosActivos.some(t => t.usuario === mensajeroSeleccionado) && (
              <button
                onClick={() => forzarCierreTurno(mensajeroSeleccionado)}
                style={{ ...dashedBtn, color: TOKENS.red, borderColor: "#FECACA", background: "#FEF2F2" }}
              >
                <ShieldAlert size={14} style={{ marginRight: 6 }} />
                Forzar Cierre de Turno
              </button>
            )}
          </div>

          <div style={{ marginTop: 16 }}>
            <h5 style={{ fontSize: 13, fontWeight: 600, color: TOKENS.muted, marginBottom: 12 }}>
              Pedidos en Memoria (Sesión Actual)
            </h5>
            
            {(!pedidosEnVivo[mensajeroSeleccionado] || pedidosEnVivo[mensajeroSeleccionado].length === 0) ? (
              <div style={{ padding: 16, textAlign: "center", border: `1px dashed ${TOKENS.line}`, borderRadius: 8, color: TOKENS.muted, fontSize: 13 }}>
                No hay pedidos en la sesión local actual de este mensajero.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {pedidosEnVivo[mensajeroSeleccionado].map(p => (
                  <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 12, border: `1px solid ${TOKENS.line}`, borderRadius: 8, background: "#fff" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: TOKENS.ink }}>
                          Pedido #{p.id}
                        </span>
                        <span style={{ 
                          fontSize: 10, 
                          padding: "2px 6px", 
                          borderRadius: 10,
                          background: p.estado === "saliendo" ? "#DBEAFE" : "#DCFCE7",
                          color: p.estado === "saliendo" ? "#1D4ED8" : "#15803D",
                          fontWeight: 600
                        }}>
                          {p.estado.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: TOKENS.muted, marginTop: 2 }}>
                        Destino: {p.destino}
                      </div>
                    </div>
                    <button
                      onClick={() => eliminarPedido(mensajeroSeleccionado, p.id)}
                      style={{ ...iconBtn, color: TOKENS.red, padding: 6, background: "#FEF2F2" }}
                      title="Eliminar este pedido permanentemente"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
