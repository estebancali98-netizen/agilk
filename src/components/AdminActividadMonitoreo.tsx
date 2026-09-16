import React, { useState, useEffect } from "react";
import { 
  Trash2, ShieldAlert, CheckCircle2, Clock, MapPin, X, AlertTriangle, 
  Package, DollarSign, Navigation, Phone, User, Calendar, Eye, RefreshCw, Check
} from "lucide-react";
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
  const [mensajeros, setMensajeros] = useState<{ usuario: string; nombres?: string; telefono?: string }[]>([]);
  const [turnosActivos, setTurnosActivos] = useState<{ usuario: string; turno: TurnoActivoState }[]>([]);
  const [pedidosEnVivo, setPedidosEnVivo] = useState<Record<string, Pedido[]>>({});
  const [entregasHistoricas, setEntregasHistoricas] = useState<Record<string, EntregaRegistro[]>>({});
  const [turnosHistoricos, setTurnosHistoricos] = useState<Record<string, TurnoRegistro[]>>({});
  const [ubicaciones, setUbicaciones] = useState<Record<string, UbicacionCoords>>({});
  const [mensajeroSeleccionado, setMensajeroSeleccionado] = useState<string | null>(null);
  const [fotoModal, setFotoModal] = useState<string | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  useEffect(() => {
    cargarMensajerosYDatos();
    const unsubTurnos = suscribirTurnosActivosTodos((lista) => {
      setTurnosActivos(lista);
    });
    return () => unsubTurnos();
  }, []);

  async function cargarMensajerosYDatos() {
    const lista = await leerLista<string>("agilk-mensajeros");
    const mensajerosData = [];
    for (const u of lista) {
      const perfil = await leerPerfil(u);
      mensajerosData.push({ usuario: u, ...perfil });
    }
    setMensajeros(mensajerosData);
    if (mensajerosData.length > 0 && !mensajeroSeleccionado) {
      setMensajeroSeleccionado(mensajerosData[0].usuario);
    }
  }

  // Suscripción o carga de datos para el mensajero seleccionado
  useEffect(() => {
    if (!mensajeroSeleccionado) return;
    setCargandoDetalle(true);

    // 1. Pedidos en vivo
    const unsubPedidos = suscribirListaAppData<Pedido>(
      `agilk-pedidos-locales:${mensajeroSeleccionado}`,
      (lista) => {
        setPedidosEnVivo(prev => ({ ...prev, [mensajeroSeleccionado]: lista || [] }));
      }
    );

    // 2. Cargar entregas, turnos y ubicación puntual
    async function cargarDetallesExtra() {
      try {
        const [entregas, turnos, ubic] = await Promise.all([
          leerLista<EntregaRegistro>(`agilk-entregas:${mensajeroSeleccionado}`),
          leerLista<TurnoRegistro>(`agilk-turnos:${mensajeroSeleccionado}`),
          leerLista<UbicacionCoords>(`agilk-ubicacion:${mensajeroSeleccionado}`).then(arr => arr[arr.length - 1] || null)
        ]);

        setEntregasHistoricas(prev => ({ ...prev, [mensajeroSeleccionado]: entregas || [] }));
        setTurnosHistoricos(prev => ({ ...prev, [mensajeroSeleccionado]: turnos || [] }));
        if (ubic) {
          setUbicaciones(prev => ({ ...prev, [mensajeroSeleccionado]: ubic }));
        }
      } catch (err) {
        console.error("Error al cargar detalles del mensajero:", err);
      } finally {
        setCargandoDetalle(false);
      }
    }

    cargarDetallesExtra();
    return () => {
      unsubPedidos();
    };
  }, [mensajeroSeleccionado]);

  async function forzarCierreTurno(usuario: string) {
    if (!confirm(`¿Estás seguro de forzar el cierre de turno para @${usuario}?`)) return;
    
    const turnoItem = turnosActivos.find(t => t.usuario === usuario);
    const turno = turnoItem?.turno;
    if (turno) {
      const duracionMin = Math.round((Date.now() - turno.inicio) / 60000);
      await agregarTurno(usuario, {
        cliente: turno.cliente || "General",
        inicio: turno.inicio,
        fin: Date.now(),
        duracionMin,
        fotoPunto: turno.fotoPunto,
        fecha: new Date().toISOString(),
      });
      await guardarTurnoActivo(usuario, null);
      alert(`Turno de @${usuario} cerrado correctamente por el administrador.`);
    } else {
      await guardarTurnoActivo(usuario, null);
      alert(`Estado de turno reseteado para @${usuario}.`);
    }
  }

  async function eliminarPedidoEnVivo(usuario: string, idPedido: number) {
    if (!confirm(`¿Estás seguro de eliminar el pedido #${idPedido} de @${usuario}?`)) return;
    const actual = pedidosEnVivo[usuario] || [];
    const nuevos = actual.filter(p => p.id !== idPedido);
    await guardarLista(`agilk-pedidos-locales:${usuario}`, nuevos);
    setPedidosEnVivo(prev => ({ ...prev, [usuario]: nuevos }));
  }

  async function eliminarEntregaHistorica(usuario: string, index: number) {
    if (!confirm(`¿Estás seguro de eliminar este registro de entrega del historial de @${usuario}?`)) return;
    const actual = entregasHistoricas[usuario] || [];
    const nuevos = actual.filter((_, i) => i !== index);
    await guardarLista(`agilk-entregas:${usuario}`, nuevos);
    setEntregasHistoricas(prev => ({ ...prev, [usuario]: nuevos }));
  }

  async function eliminarTurnoHistorico(usuario: string, index: number) {
    if (!confirm(`¿Estás seguro de eliminar este registro de turno de @${usuario}?`)) return;
    const actual = turnosHistoricos[usuario] || [];
    const nuevos = actual.filter((_, i) => i !== index);
    await guardarLista(`agilk-turnos:${usuario}`, nuevos);
    setTurnosHistoricos(prev => ({ ...prev, [usuario]: nuevos }));
  }

  const turnoActivoObj = turnosActivos.find(t => t.usuario === mensajeroSeleccionado)?.turno;
  const listaPedidos = mensajeroSeleccionado ? (pedidosEnVivo[mensajeroSeleccionado] || []) : [];
  const listaEntregas = mensajeroSeleccionado ? (entregasHistoricas[mensajeroSeleccionado] || []) : [];
  const listaTurnos = mensajeroSeleccionado ? (turnosHistoricos[mensajeroSeleccionado] || []) : [];
  const ubicacionActual = mensajeroSeleccionado ? ubicaciones[mensajeroSeleccionado] : null;

  // Cálculos del turno actual y pedidos en ruta
  const pedidosEnRuta = listaPedidos.filter(p => p.estado === "saliendo");
  const pedidosEntregadosSesion = listaPedidos.filter(p => p.estado === "entregado");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 14 }}>
      {/* Cabecera y Selector de Mensajeros */}
      <div style={{ ...cardStyle, background: "#FAFBFD", border: "1px solid #E2E8F0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: TOKENS.ink, fontFamily: "'Space Grotesk', sans-serif" }}>
              Monitoreo Integral de Mensajeros
            </h3>
            <p style={{ fontSize: 13, color: TOKENS.muted, marginTop: 2 }}>
              Supervisa turnos en tiempo real, pedidos en ruta, ubicaciones GPS y gestiona registros con total control.
            </p>
          </div>
          <button 
            onClick={cargarMensajerosYDatos}
            style={{ ...dashedBtn, padding: "6px 12px", fontSize: 12 }}
            title="Actualizar datos"
          >
            <RefreshCw size={14} style={{ marginRight: 6 }} /> Actualizar
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, paddingTop: 4 }}>
          {mensajeros.map(m => {
            const activo = turnosActivos.some(t => t.usuario === m.usuario);
            const isSelected = mensajeroSeleccionado === m.usuario;
            return (
              <button
                key={m.usuario}
                onClick={() => setMensajeroSeleccionado(m.usuario)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 14,
                  fontSize: 13,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  border: isSelected ? `2px solid ${TOKENS.blue}` : `1px solid ${TOKENS.line}`,
                  background: isSelected ? "#EFF6FF" : "#fff",
                  color: isSelected ? TOKENS.blueDeep : TOKENS.ink,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  boxShadow: isSelected ? "0 2px 8px rgba(18,62,143,0.1)" : "none",
                  transition: "all 0.2s"
                }}
              >
                <div style={{ 
                  width: 9, 
                  height: 9, 
                  borderRadius: "50%", 
                  background: activo ? TOKENS.green : TOKENS.muted,
                  boxShadow: activo ? "0 0 0 3px rgba(22,101,52,0.15)" : "none"
                }} />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontWeight: 700 }}>@{m.usuario}</div>
                  {m.nombres && <div style={{ fontSize: 11, color: TOKENS.muted }}>{m.nombres}</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {mensajeroSeleccionado && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Tarjeta de Estado Principal del Mensajero */}
          <div style={{ ...cardStyle, border: "1px solid #CBD5E1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h4 style={{ fontSize: 18, fontWeight: 700, color: TOKENS.blueDeep, fontFamily: "'Space Grotesk', sans-serif" }}>
                    @{mensajeroSeleccionado}
                  </h4>
                  {turnoActivoObj ? (
                    <span style={{ background: "#DCFCE7", color: "#15803D", padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={12} /> EN TURNO ACTIVO
                    </span>
                  ) : (
                    <span style={{ background: "#F1F5F9", color: TOKENS.muted, padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
                      FUERA DE SERVICIO
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: TOKENS.muted, marginTop: 4, display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {mensajeros.find(m => m.usuario === mensajeroSeleccionado)?.nombres && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <User size={13} /> {mensajeros.find(m => m.usuario === mensajeroSeleccionado)?.nombres}
                    </span>
                  )}
                  {mensajeros.find(m => m.usuario === mensajeroSeleccionado)?.telefono && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <Phone size={13} /> {mensajeros.find(m => m.usuario === mensajeroSeleccionado)?.telefono}
                    </span>
                  )}
                </div>
              </div>

              {turnoActivoObj && (
                <button
                  onClick={() => forzarCierreTurno(mensajeroSeleccionado)}
                  style={{ ...dashedBtn, color: TOKENS.red, borderColor: "#FECACA", background: "#FEF2F2", fontWeight: 600 }}
                >
                  <ShieldAlert size={14} style={{ marginRight: 6 }} />
                  Forzar Cierre de Turno
                </button>
              )}
            </div>

            {/* Grid de Métricas en Vivo del Turno */}
            <div style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
              gap: 12, 
              padding: 16, 
              background: "#F8FAFC", 
              borderRadius: 12,
              border: `1px solid ${TOKENS.line}`
            }}>
              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Punto / Comercio Actual</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: TOKENS.ink, marginTop: 2 }}>
                  {turnoActivoObj?.cliente || "Ninguno"}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Tiempo en Turno</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: TOKENS.blueDeep, marginTop: 2 }}>
                  {turnoActivoObj ? tiempoDesde(turnoActivoObj.inicio) : "Inactivo"}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Pedidos en Ruta (Activos)</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: pedidosEnRuta.length > 0 ? "#D97706" : TOKENS.ink, marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
                  {pedidosEnRuta.length} en curso
                  {pedidosEnRuta.length > 0 && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#D97706", animation: "pulse 1.5s infinite" }} />}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Entregados en la Sesión</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#166534", marginTop: 2 }}>
                  {pedidosEntregadosSesion.length} completados
                </div>
              </div>
            </div>

            {/* Foto de inicio de turno si existe */}
            {turnoActivoObj?.fotoPunto && (
              <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#fff", borderRadius: 8, border: `1px solid ${TOKENS.line}` }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: TOKENS.muted }}>Fotografía de Punto (Inicio de Turno):</span>
                <button 
                  onClick={() => setFotoModal(turnoActivoObj.fotoPunto || null)}
                  style={{ ...primaryBtnSm, fontSize: 11, padding: "4px 10px", display: "flex", alignItems: "center", gap: 4 }}
                >
                  <Eye size={12} /> Ver Foto
                </button>
              </div>
            )}

            {/* Ubicación GPS Reciente */}
            {ubicacionActual && (
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: TOKENS.muted }}>
                <MapPin size={14} color={TOKENS.blue} />
                <span>Última ubicación GPS: <b>{ubicacionActual.lat.toFixed(5)}, {ubicacionActual.lng.toFixed(5)}</b></span>
                {ubicacionActual.ts && <span>({tiempoDesde(ubicacionActual.ts)})</span>}
              </div>
            )}
          </div>

          {/* Sección 1: Pedidos en Curso / En Ruta (Sesión Actual) */}
          <div style={{ ...cardStyle }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h5 style={{ fontSize: 15, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 6 }}>
                <Navigation size={16} color={TOKENS.blue} /> Pedidos en Ruta y Activos ({listaPedidos.length})
              </h5>
            </div>

            {listaPedidos.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", border: `1px dashed ${TOKENS.line}`, borderRadius: 10, color: TOKENS.muted, fontSize: 13 }}>
                El mensajero no tiene pedidos registrados en su sesión actual en vivo.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
                {listaPedidos.map(p => (
                  <div key={p.id} style={{ padding: 14, border: `1px solid ${TOKENS.line}`, borderRadius: 12, background: "#fff", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: TOKENS.blueDeep }}>
                          Pedido #{p.id}
                        </span>
                        <span style={{ 
                          fontSize: 10, 
                          padding: "3px 8px", 
                          borderRadius: 99,
                          background: p.estado === "saliendo" ? "#DBEAFE" : "#DCFCE7",
                          color: p.estado === "saliendo" ? "#1D4ED8" : "#15803D",
                          fontWeight: 700
                        }}>
                          {p.estado === "saliendo" ? "EN RUTA" : "ENTREGADO"}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: TOKENS.ink }}>
                        Destino: {p.destino}
                      </div>
                      <div style={{ fontSize: 12, color: TOKENS.muted, marginTop: 2 }}>
                        Cliente: {p.cliente || "Directo"} • Pago: <b>{p.metodoPago}</b>
                      </div>
                      <div style={{ fontSize: 11, color: TOKENS.muted, marginTop: 4 }}>
                        Salida: {tiempoDesde(p.salidaTs)}
                      </div>

                      {p.nota && (
                        <div style={{ fontSize: 11, color: TOKENS.amber, background: TOKENS.amberBg, padding: "4px 8px", borderRadius: 6, marginTop: 6 }}>
                          Nota: {p.nota}
                        </div>
                      )}

                      {/* Fotos de entrega o datafono si existen */}
                      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                        {p.foto && (
                          <button onClick={() => setFotoModal(p.foto)} style={{ ...primaryBtnSm, fontSize: 10, padding: "3px 8px" }}>
                            Ver Foto Entrega
                          </button>
                        )}
                        {p.fotoDatafono && (
                          <button onClick={() => setFotoModal(p.fotoDatafono || null)} style={{ ...primaryBtnSm, fontSize: 10, padding: "3px 8px" }}>
                            Ver Datáfono
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end", borderTop: `1px solid ${TOKENS.line}`, paddingTop: 8 }}>
                      <button
                        onClick={() => eliminarPedidoEnVivo(mensajeroSeleccionado, p.id)}
                        style={{ ...iconBtn, color: TOKENS.red, padding: 6, background: "#FEF2F2", fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}
                        title="Eliminar este pedido de la memoria"
                      >
                        <Trash2 size={13} /> Eliminar Pedido
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sección 2: Historial de Entregas Registradas */}
          <div style={{ ...cardStyle }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h5 style={{ fontSize: 15, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 6 }}>
                <Package size={16} color={TOKENS.blue} /> Historial de Entregas Guardadas ({listaEntregas.length})
              </h5>
            </div>

            {listaEntregas.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", border: `1px dashed ${TOKENS.line}`, borderRadius: 10, color: TOKENS.muted, fontSize: 13 }}>
                No hay entregas registradas en el historial permanente de este mensajero.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 300, overflowY: "auto" }}>
                {listaEntregas.map((ent, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 10, border: `1px solid ${TOKENS.line}`, borderRadius: 8, background: "#fff" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: TOKENS.ink }}>
                        {ent.destino} <span style={{ fontWeight: 400, color: TOKENS.muted }}>({ent.cliente})</span>
                      </div>
                      <div style={{ fontSize: 11, color: TOKENS.muted, display: "flex", gap: 10, marginTop: 2 }}>
                        <span>Pago: <b>{ent.metodoPago}</b></span>
                        <span>Duración: <b>{ent.duracionMin} min</b></span>
                        <span>{new Date(ent.fecha).toLocaleString()}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {ent.foto && (
                        <button onClick={() => setFotoModal(ent.foto || null)} style={{ ...iconBtn, padding: 6, background: TOKENS.paper }} title="Ver foto">
                          <Eye size={13} />
                        </button>
                      )}
                      <button
                        onClick={() => eliminarEntregaHistorica(mensajeroSeleccionado, idx)}
                        style={{ ...iconBtn, color: TOKENS.red, padding: 6, background: "#FEF2F2" }}
                        title="Eliminar registro de entrega"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sección 3: Historial de Turnos */}
          <div style={{ ...cardStyle }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h5 style={{ fontSize: 15, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={16} color={TOKENS.blue} /> Historial de Turnos y Jornadas ({listaTurnos.length})
              </h5>
            </div>

            {listaTurnos.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", border: `1px dashed ${TOKENS.line}`, borderRadius: 10, color: TOKENS.muted, fontSize: 13 }}>
                No hay turnos finalizados registrados para este mensajero.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 250, overflowY: "auto" }}>
                {listaTurnos.map((t, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 10, border: `1px solid ${TOKENS.line}`, borderRadius: 8, background: "#fff" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: TOKENS.ink }}>
                        Punto: {t.cliente}
                      </div>
                      <div style={{ fontSize: 11, color: TOKENS.muted, display: "flex", gap: 10, marginTop: 2 }}>
                        <span>Duración: <b>{t.duracionMin} min</b></span>
                        <span>{new Date(t.inicio).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {t.fotoPunto && (
                        <button onClick={() => setFotoModal(t.fotoPunto || null)} style={{ ...iconBtn, padding: 6, background: TOKENS.paper }} title="Ver foto punto">
                          <Eye size={13} />
                        </button>
                      )}
                      <button
                        onClick={() => eliminarTurnoHistorico(mensajeroSeleccionado, idx)}
                        style={{ ...iconBtn, color: TOKENS.red, padding: 6, background: "#FEF2F2" }}
                        title="Eliminar registro de turno"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal para Visualizar Fotografías */}
      {fotoModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          background: "rgba(0,0,0,0.75)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: 20
        }}>
          <div style={{ background: "#fff", padding: 16, borderRadius: 16, maxWidth: 500, width: "100%", position: "relative", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h4 style={{ fontSize: 15, fontWeight: 700, color: TOKENS.ink }}>Visualización de Fotografía</h4>
              <button onClick={() => setFotoModal(null)} style={{ ...iconBtn, background: TOKENS.paper }}>
                <X size={16} />
              </button>
            </div>
            <div style={{ width: "100%", maxHeight: "70vh", overflow: "hidden", borderRadius: 8, display: "flex", justifyContent: "center", background: "#000" }}>
              <img src={fotoModal} alt="Evidencia fotográfica" style={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain" }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
