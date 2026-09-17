import React, { useState, useEffect } from "react";
import { 
  Trash2, ShieldAlert, CheckCircle2, Clock, MapPin, X, AlertTriangle, 
  Package, DollarSign, Navigation, Phone, User, Calendar, Eye, RefreshCw, Check,
  MessageCircle, Plus, Search, ExternalLink, Compass, ArrowUpRight
} from "lucide-react";
import { 
  leerLista, 
  guardarLista, 
  guardarTurnoActivo,
  suscribirListaAppData,
  suscribirTurnosActivosTodos,
  leerPerfil,
  leerClientes,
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
import { Pedido, TurnoActivoState, TurnoRegistro, UbicacionCoords, EntregaRegistro, Cliente } from "../types";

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

  // Estados de filtro y búsqueda
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"todos" | "activos" | "inactivos">("todos");

  // Modal de asignación directa de pedido
  const [modalAsignar, setModalAsignar] = useState(false);
  const [clientesDisponibles, setClientesDisponibles] = useState<string[]>([]);
  const [formAsignar, setFormAsignar] = useState({
    cliente: "",
    destino: "",
    metodoPago: "Efectivo",
    valorCobrar: "",
    nota: "",
  });
  const [toastMensaje, setToastMensaje] = useState<string | null>(null);

  function mostrarToast(msg: string) {
    setToastMensaje(msg);
    setTimeout(() => setToastMensaje(null), 3500);
  }

  useEffect(() => {
    cargarMensajerosYDatos();
    const unsubTurnos = suscribirTurnosActivosTodos((lista) => {
      setTurnosActivos(lista);
    });
    return () => unsubTurnos();
  }, []);

  async function cargarMensajerosYDatos() {
    const [listaMensajeros, clientesMap] = await Promise.all([
      leerLista<string>("agilk-mensajeros"),
      leerClientes(),
    ]);

    const nombresClientes = Object.keys(clientesMap || {});
    setClientesDisponibles(nombresClientes);

    const mensajerosData = [];
    for (const u of listaMensajeros) {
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
      mostrarToast(`Turno de @${usuario} cerrado correctamente por el administrador.`);
    } else {
      await guardarTurnoActivo(usuario, null);
      mostrarToast(`Estado de turno reseteado para @${usuario}.`);
    }
  }

  async function marcarPedidoEntregadoAdmin(usuario: string, pedido: Pedido) {
    if (!confirm(`¿Confirmar entrega del pedido #${pedido.id} a "${pedido.destino}"?`)) return;

    const ahora = Date.now();
    const duracionMin = pedido.salidaTs ? Math.round((ahora - pedido.salidaTs) / 60000) : 0;

    // Actualizar pedido local en vivo
    const actual = pedidosEnVivo[usuario] || [];
    const nuevos = actual.map(p => 
      p.id === pedido.id 
        ? { ...p, estado: "entregado" as const, entregaTs: ahora, duracionMin } 
        : p
    );
    await guardarLista(`agilk-pedidos-locales:${usuario}`, nuevos);
    setPedidosEnVivo(prev => ({ ...prev, [usuario]: nuevos }));

    // Registrar en histórico de entregas
    const nuevaEntrega: EntregaRegistro = {
      fecha: new Date().toISOString(),
      cliente: pedido.cliente || "Directo",
      destino: pedido.destino,
      metodoPago: pedido.metodoPago || "Efectivo",
      duracionMin,
      foto: pedido.foto || "",
      fotoDatafono: pedido.fotoDatafono,
      nota: pedido.nota || undefined,
    };
    const historialActual = entregasHistoricas[usuario] || [];
    const nuevoHistorial = [nuevaEntrega, ...historialActual];
    await guardarLista(`agilk-entregas:${usuario}`, nuevoHistorial);
    setEntregasHistoricas(prev => ({ ...prev, [usuario]: nuevoHistorial }));

    mostrarToast(`¡Pedido #${pedido.id} marcado como entregado con éxito!`);
  }

  async function asignarPedidoDirecto(e: React.FormEvent) {
    e.preventDefault();
    if (!mensajeroSeleccionado) return;
    if (!formAsignar.destino.trim()) {
      alert("Por favor ingresa la dirección de entrega.");
      return;
    }

    const nuevoPedido: Pedido = {
      id: Date.now(),
      cliente: formAsignar.cliente.trim() || turnoActivoObj?.cliente || "Despacho Central",
      destino: formAsignar.destino.trim(),
      metodoPago: formAsignar.metodoPago,
      nota: [formAsignar.nota.trim(), formAsignar.valorCobrar ? `Cobrar: $${formAsignar.valorCobrar}` : ""].filter(Boolean).join(" · "),
      foto: null,
      observacion: null,
      observacionTs: null,
      estado: "saliendo",
      salidaTs: Date.now(),
      entregaTs: null,
    };

    const actual = pedidosEnVivo[mensajeroSeleccionado] || [];
    const actualizados = [nuevoPedido, ...actual];

    await guardarLista(`agilk-pedidos-locales:${mensajeroSeleccionado}`, actualizados);
    setPedidosEnVivo(prev => ({ ...prev, [mensajeroSeleccionado]: actualizados }));

    setFormAsignar({
      cliente: "",
      destino: "",
      metodoPago: "Efectivo",
      valorCobrar: "",
      nota: "",
    });
    setModalAsignar(false);
    mostrarToast(`¡Pedido #${nuevoPedido.id} asignado a @${mensajeroSeleccionado}!`);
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

  function contactarWhatsApp(telefono?: string, nombres?: string) {
    if (!telefono) {
      alert("Este mensajero no tiene un teléfono registrado.");
      return;
    }
    const cleanTel = telefono.replace(/\D/g, "");
    const fullTel = cleanTel.startsWith("57") ? cleanTel : `57${cleanTel}`;
    const nombreMensajero = nombres || mensajeroSeleccionado;
    const texto = encodeURIComponent(`Hola ${nombreMensajero}, te contacto desde la Central de Monitoreo Ágil-K.`);
    window.open(`https://wa.me/${fullTel}?text=${texto}`, "_blank");
  }

  const turnoActivoObj = turnosActivos.find(t => t.usuario === mensajeroSeleccionado)?.turno;
  const listaPedidos = mensajeroSeleccionado ? (pedidosEnVivo[mensajeroSeleccionado] || []) : [];
  const listaEntregas = mensajeroSeleccionado ? (entregasHistoricas[mensajeroSeleccionado] || []) : [];
  const listaTurnos = mensajeroSeleccionado ? (turnosHistoricos[mensajeroSeleccionado] || []) : [];
  const ubicacionActual = mensajeroSeleccionado ? ubicaciones[mensajeroSeleccionado] : null;

  // Cálculos del turno actual y pedidos en ruta
  const pedidosEnRuta = listaPedidos.filter(p => p.estado === "saliendo");
  const pedidosEntregadosSesion = listaPedidos.filter(p => p.estado === "entregado");

  // Filtrado de mensajeros por búsqueda y estado
  const mensajerosFiltrados = mensajeros.filter(m => {
    const activo = turnosActivos.some(t => t.usuario === m.usuario);
    if (filtroEstado === "activos" && !activo) return false;
    if (filtroEstado === "inactivos" && activo) return false;

    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return m.usuario.toLowerCase().includes(q) || (m.nombres || "").toLowerCase().includes(q);
  });

  const totalActivosCount = mensajeros.filter(m => turnosActivos.some(t => t.usuario === m.usuario)).length;
  const perfilSeleccionado = mensajeros.find(m => m.usuario === mensajeroSeleccionado);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 14 }}>
      {/* Toast de notificación */}
      {toastMensaje && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            background: "#0F172A",
            color: "#FFFFFF",
            padding: "12px 18px",
            borderRadius: 10,
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={16} color="#4ADE80" />
          <span>{toastMensaje}</span>
        </div>
      )}

      {/* Cabecera y Selector de Mensajeros con Búsqueda y Filtros */}
      <div style={{ ...cardStyle, background: "#FAFBFD", border: "1px solid #E2E8F0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: TOKENS.ink, fontFamily: "'Space Grotesk', sans-serif" }}>
              Monitoreo Integral de Mensajeros
            </h3>
            <p style={{ fontSize: 13, color: TOKENS.muted, marginTop: 2 }}>
              Supervisa turnos en tiempo real, despacha pedidos, coordina por WhatsApp y visualiza el historial de entregas.
            </p>
          </div>
          <button 
            type="button"
            onClick={cargarMensajerosYDatos}
            style={{ ...dashedBtn, padding: "6px 12px", fontSize: 12 }}
            title="Actualizar datos en vivo"
          >
            <RefreshCw size={14} style={{ marginRight: 6 }} /> Actualizar
          </button>
        </div>

        {/* Barra de Filtros y Búsqueda */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 12 }}>
          <div style={{ position: "relative", flex: "1 1 200px" }}>
            <Search size={14} color={TOKENS.muted} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
            <input
              type="text"
              placeholder="Buscar por usuario o nombre..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 10px 7px 32px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.line}`,
                fontSize: 12.5,
                background: "#FFFFFF",
                outline: "none",
              }}
            />
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              onClick={() => setFiltroEstado("todos")}
              style={{
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 600,
                border: `1px solid ${filtroEstado === "todos" ? TOKENS.blue : TOKENS.line}`,
                background: filtroEstado === "todos" ? "#EFF6FF" : "#FFFFFF",
                color: filtroEstado === "todos" ? TOKENS.blueDeep : TOKENS.muted,
                cursor: "pointer",
              }}
            >
              Todos ({mensajeros.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroEstado("activos")}
              style={{
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 600,
                border: `1px solid ${filtroEstado === "activos" ? "#22C55E" : TOKENS.line}`,
                background: filtroEstado === "activos" ? "#DCFCE7" : "#FFFFFF",
                color: filtroEstado === "activos" ? "#15803D" : TOKENS.muted,
                cursor: "pointer",
              }}
            >
              En Turno ({totalActivosCount})
            </button>
            <button
              type="button"
              onClick={() => setFiltroEstado("inactivos")}
              style={{
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 600,
                border: `1px solid ${filtroEstado === "inactivos" ? "#94A3B8" : TOKENS.line}`,
                background: filtroEstado === "inactivos" ? "#F1F5F9" : "#FFFFFF",
                color: filtroEstado === "inactivos" ? "#334155" : TOKENS.muted,
                cursor: "pointer",
              }}
            >
              Fuera de Servicio ({mensajeros.length - totalActivosCount})
            </button>
          </div>
        </div>

        {/* Carrusel de Mensajeros */}
        {mensajerosFiltrados.length === 0 ? (
          <div style={{ padding: "14px", textAlign: "center", fontSize: 12, color: TOKENS.muted, background: "#FFFFFF", borderRadius: 8, border: `1px dashed ${TOKENS.line}` }}>
            No se encontraron mensajeros con los filtros actuales.
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, paddingTop: 4 }}>
            {mensajerosFiltrados.map(m => {
              const activo = turnosActivos.some(t => t.usuario === m.usuario);
              const isSelected = mensajeroSeleccionado === m.usuario;
              return (
                <button
                  key={m.usuario}
                  onClick={() => setMensajeroSeleccionado(m.usuario)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 12,
                    fontSize: 12.5,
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
                    {m.nombres && <div style={{ fontSize: 10.5, color: TOKENS.muted }}>{m.nombres}</div>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {mensajeroSeleccionado && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Tarjeta de Estado Principal del Mensajero */}
          <div style={{ ...cardStyle, border: "1px solid #CBD5E1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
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
                <div style={{ fontSize: 13, color: TOKENS.muted, marginTop: 4, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                  {perfilSeleccionado?.nombres && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <User size={13} /> {perfilSeleccionado.nombres}
                    </span>
                  )}
                  {perfilSeleccionado?.telefono && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <Phone size={13} /> {perfilSeleccionado.telefono}
                    </span>
                  )}
                </div>
              </div>

              {/* Botones de acción rápida: Asignar Pedido, Contactar WhatsApp, Llamar y Cerrar Turno */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => setModalAsignar(true)}
                  style={{
                    background: "#123E8F",
                    color: "#FFFFFF",
                    border: "none",
                    padding: "7px 12px",
                    borderRadius: 8,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  title="Despachar un nuevo pedido directamente a este mensajero"
                >
                  <Plus size={14} /> Asignar Pedido
                </button>

                {perfilSeleccionado?.telefono && (
                  <button
                    type="button"
                    onClick={() => contactarWhatsApp(perfilSeleccionado.telefono, perfilSeleccionado.nombres)}
                    style={{
                      background: "#ECFDF5",
                      border: "1px solid #A7F3D0",
                      color: "#047857",
                      padding: "7px 10px",
                      borderRadius: 8,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                    title="Enviar mensaje de WhatsApp al mensajero"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </button>
                )}

                {turnoActivoObj && (
                  <button
                    type="button"
                    onClick={() => forzarCierreTurno(mensajeroSeleccionado)}
                    style={{ ...dashedBtn, color: TOKENS.red, borderColor: "#FECACA", background: "#FEF2F2", fontWeight: 600, padding: "6px 10px" }}
                  >
                    <ShieldAlert size={14} style={{ marginRight: 4 }} />
                    Cerrar Turno
                  </button>
                )}
              </div>
            </div>

            {/* Grid de Métricas en Vivo del Turno */}
            <div style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", 
              gap: 12, 
              padding: 14, 
              background: "#F8FAFC", 
              borderRadius: 12,
              border: `1px solid ${TOKENS.line}`
            }}>
              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Punto / Comercio Actual</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: TOKENS.ink, marginTop: 2 }}>
                  {turnoActivoObj?.cliente || "Ninguno asignado"}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Tiempo en Turno</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: TOKENS.blueDeep, marginTop: 2 }}>
                  {turnoActivoObj ? tiempoDesde(turnoActivoObj.inicio) : "Inactivo"}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Pedidos en Curso</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: pedidosEnRuta.length > 0 ? "#D97706" : TOKENS.ink, marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
                  {pedidosEnRuta.length} en ruta
                  {pedidosEnRuta.length > 0 && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#D97706" }} />}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Entregas de la Sesión</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#166534", marginTop: 2 }}>
                  {pedidosEntregadosSesion.length} pedidos
                </div>
              </div>
            </div>

            {/* Foto de inicio de turno si existe */}
            {turnoActivoObj?.fotoPunto && (
              <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#fff", borderRadius: 8, border: `1px solid ${TOKENS.line}` }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: TOKENS.muted }}>Fotografía de Punto (Inicio de Turno):</span>
                <button 
                  type="button"
                  onClick={() => setFotoModal(turnoActivoObj.fotoPunto || null)}
                  style={{ ...primaryBtnSm, fontSize: 11, padding: "4px 10px", display: "flex", alignItems: "center", gap: 4 }}
                >
                  <Eye size={12} /> Ver Foto
                </button>
              </div>
            )}

            {/* Ubicación GPS Reciente y Accesos de Navegación */}
            {ubicacionActual && (
              <div style={{ marginTop: 12, padding: "8px 12px", background: "#EFF6FF", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: TOKENS.blueDeep }}>
                  <MapPin size={15} color={TOKENS.blue} />
                  <span>
                    GPS en tiempo real: <b>{ubicacionActual.lat.toFixed(5)}, {ubicacionActual.lng.toFixed(5)}</b>
                    {ubicacionActual.ts && <span style={{ color: TOKENS.muted, marginLeft: 6 }}>({tiempoDesde(ubicacionActual.ts)})</span>}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <a
                    href={`https://www.google.com/maps?q=${ubicacionActual.lat},${ubicacionActual.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "4px 8px",
                      borderRadius: 6,
                      background: "#FFFFFF",
                      border: "1px solid #BFDBFE",
                      color: "#123E8F",
                      fontSize: 11,
                      fontWeight: 600,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <ExternalLink size={12} /> Google Maps
                  </a>
                  <a
                    href={`https://waze.com/ul?ll=${ubicacionActual.lat},${ubicacionActual.lng}&navigate=yes`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "4px 8px",
                      borderRadius: 6,
                      background: "#FFFFFF",
                      border: "1px solid #BFDBFE",
                      color: "#0284C7",
                      fontSize: 11,
                      fontWeight: 600,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Compass size={12} /> Waze
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Sección 1: Pedidos en Curso / En Ruta (Sesión Actual) */}
          <div style={{ ...cardStyle }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h5 style={{ fontSize: 15, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 6 }}>
                <Navigation size={16} color={TOKENS.blue} /> Pedidos en Ruta y Activos ({listaPedidos.length})
              </h5>
              <button
                type="button"
                onClick={() => setModalAsignar(true)}
                style={{
                  background: "#F1F5FD",
                  border: "1px solid #BFDBFE",
                  color: "#123E8F",
                  padding: "5px 10px",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: 11,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Plus size={13} /> Nuevo Pedido
              </button>
            </div>

            {listaPedidos.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", border: `1px dashed ${TOKENS.line}`, borderRadius: 10, color: TOKENS.muted, fontSize: 13 }}>
                El mensajero no tiene pedidos registrados en su sesión actual en vivo.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 12 }}>
                {listaPedidos.map(p => (
                  <div key={p.id} style={{ padding: 14, border: `1px solid ${p.estado === "saliendo" ? "#BFDBFE" : TOKENS.line}`, borderRadius: 12, background: p.estado === "saliendo" ? "#FAFCFF" : "#fff", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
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
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: TOKENS.ink }}>
                        {p.destino}
                      </div>
                      <div style={{ fontSize: 12, color: TOKENS.muted, marginTop: 2 }}>
                        Cliente: <b>{p.cliente || "Directo"}</b> • Pago: <b>{p.metodoPago}</b>
                      </div>
                      <div style={{ fontSize: 11, color: TOKENS.muted, marginTop: 4 }}>
                        Salida: {tiempoDesde(p.salidaTs)}
                      </div>

                      {p.nota && (
                        <div style={{ fontSize: 11, color: TOKENS.amber, background: TOKENS.amberBg, padding: "5px 8px", borderRadius: 6, marginTop: 6 }}>
                          <b>Nota:</b> {p.nota}
                        </div>
                      )}

                      {/* Fotos de entrega o datafono si existen */}
                      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                        {p.foto && (
                          <button type="button" onClick={() => setFotoModal(p.foto)} style={{ ...primaryBtnSm, fontSize: 10, padding: "3px 8px" }}>
                            Ver Foto Entrega
                          </button>
                        )}
                        {p.fotoDatafono && (
                          <button type="button" onClick={() => setFotoModal(p.fotoDatafono || null)} style={{ ...primaryBtnSm, fontSize: 10, padding: "3px 8px" }}>
                            Ver Datáfono
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${TOKENS.line}`, paddingTop: 8, marginTop: 4 }}>
                      {p.estado === "saliendo" ? (
                        <button
                          type="button"
                          onClick={() => marcarPedidoEntregadoAdmin(mensajeroSeleccionado, p)}
                          style={{
                            background: "#DCFCE7",
                            border: "1px solid #BBF7D0",
                            color: "#15803D",
                            padding: "5px 10px",
                            borderRadius: 6,
                            cursor: "pointer",
                            fontSize: 11.5,
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                          title="Confirmar que el pedido fue entregado al destinatario"
                        >
                          <Check size={13} /> Marcar Entregado
                        </button>
                      ) : (
                        <span style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>Entregado en {p.duracionMin || 0} min</span>
                      )}

                      <button
                        type="button"
                        onClick={() => eliminarPedidoEnVivo(mensajeroSeleccionado, p.id)}
                        style={{ ...iconBtn, color: TOKENS.red, padding: 6, background: "#FEF2F2", fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}
                        title="Eliminar este pedido de la memoria"
                      >
                        <Trash2 size={13} />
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
                        <button type="button" onClick={() => setFotoModal(ent.foto || null)} style={{ ...iconBtn, padding: 6, background: TOKENS.paper }} title="Ver foto de entrega">
                          <Eye size={13} />
                        </button>
                      )}
                      <button
                        type="button"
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
                        <button type="button" onClick={() => setFotoModal(t.fotoPunto || null)} style={{ ...iconBtn, padding: 6, background: TOKENS.paper }} title="Ver foto punto">
                          <Eye size={13} />
                        </button>
                      )}
                      <button
                        type="button"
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

      {/* Modal: Asignar Nuevo Pedido Directo */}
      {modalAsignar && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          background: "rgba(15,23,42,0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{ background: "#FFFFFF", padding: 20, borderRadius: 16, maxWidth: 460, width: "100%", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <h4 style={{ fontSize: 16, fontWeight: 700, color: TOKENS.ink }}>Asignar Pedido a @{mensajeroSeleccionado}</h4>
                <p style={{ fontSize: 12, color: TOKENS.muted, marginTop: 1 }}>Se despachará inmediatamente a la pantalla del mensajero.</p>
              </div>
              <button type="button" onClick={() => setModalAsignar(false)} style={{ ...iconBtn, background: TOKENS.paper }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={asignarPedidoDirecto} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.ink, marginBottom: 4 }}>
                  Comercio / Cliente
                </label>
                <input
                  type="text"
                  list="lista-clientes-sugeridos"
                  placeholder={turnoActivoObj?.cliente || "Ej: Pizzería Roma, Farmacia Central..."}
                  value={formAsignar.cliente}
                  onChange={(e) => setFormAsignar({ ...formAsignar, cliente: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    fontSize: 13,
                    outline: "none",
                  }}
                />
                <datalist id="lista-clientes-sugeridos">
                  {clientesDisponibles.map(c => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.ink, marginBottom: 4 }}>
                  Dirección de Entrega (Destino) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Calle 45 # 12-34 Apt 302"
                  value={formAsignar.destino}
                  onChange={(e) => setFormAsignar({ ...formAsignar, destino: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    fontSize: 13,
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.ink, marginBottom: 4 }}>
                    Método de Pago
                  </label>
                  <select
                    value={formAsignar.metodoPago}
                    onChange={(e) => setFormAsignar({ ...formAsignar, metodoPago: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: `1px solid ${TOKENS.line}`,
                      fontSize: 13,
                      outline: "none",
                      background: "#FFFFFF",
                    }}
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Datáfono">Datáfono</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Ya Pagado">Ya Pagado</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.ink, marginBottom: 4 }}>
                    Valor a Cobrar (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 35000"
                    value={formAsignar.valorCobrar}
                    onChange={(e) => setFormAsignar({ ...formAsignar, valorCobrar: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: `1px solid ${TOKENS.line}`,
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.ink, marginBottom: 4 }}>
                  Instrucciones o Notas Especiales
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej: Timbre blanco, llamar al llegar, entregar a nombre de Carlos..."
                  value={formAsignar.nota}
                  onChange={(e) => setFormAsignar({ ...formAsignar, nota: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.line}`,
                    fontSize: 13,
                    outline: "none",
                    resize: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalAsignar(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 8,
                    background: "#F1F5F9",
                    border: "1px solid #E2E8F0",
                    color: "#475569",
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: "#123E8F",
                    border: "none",
                    color: "#FFFFFF",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Plus size={14} /> Despachar Pedido
                </button>
              </div>
            </form>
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
