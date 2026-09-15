import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Package,
  CheckCircle2,
  Clock,
  LogOut,
  Plus,
  X,
  Navigation,
  Camera,
  Banknote,
  BarChart3,
  Building2,
  AlertTriangle,
  MapPin,
  ExternalLink,
  Compass,
  PhoneOff,
  Clock3,
  Wrench,
  Building,
  CloudRain,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import { Pedido, RendimientoData, UbicacionCoords, NovedadItem, TipoNovedad } from "../types";
import {
  Logo,
  StatusPill,
  Metric,
  TOKENS,
  METODOS,
  shellStyle,
  phoneStyle,
  inputStyle,
  primaryBtn,
  primaryBtnSm,
  ghostBtnOnDark,
  iconBtn,
  listBtn,
  dashedBtn,
  metodoBtn,
  cardStyle,
  cardTitle,
  metaRow,
  emptyStyle,
  fotoRemoveBtn,
  observacionChip,
  tabsRow,
  tabBtn,
} from "./Common";
import {
  leerClientes,
  agregarTurno,
  agregarEntrega,
  guardarUbicacion,
  leerLista,
  guardarLista,
  registrarNovedad,
} from "../services/storage";
import { calcularEstimacionEntrega, EstimacionRuta } from "../utils/geoUtils";

interface MensajeroViewProps {
  nombre: string;
  onLogout: () => void;
}

// Opciones predefinidas de novedades e incidencias
const OPCIONES_NOVEDADES: { tipo: TipoNovedad; label: string; icon: React.ComponentType<{ size?: number; className?: string }>; color: string; bg: string }[] = [
  { tipo: "varado", label: "Varado / Avería mecánica", icon: Wrench, color: "#DC2626", bg: "#FEE2E2" },
  { tipo: "esperando_cliente", label: "Esperando al cliente", icon: Clock3, color: "#D97706", bg: "#FEF3C7" },
  { tipo: "cliente_no_responde", label: "Cliente no responde", icon: PhoneOff, color: "#EA580C", bg: "#FFEDD5" },
  { tipo: "dejado_en_porteria", label: "Dejado en portería", icon: Building, color: "#2563EB", bg: "#DBEAFE" },
  { tipo: "lluvia_fuerte", label: "Lluvia fuerte / Clima", icon: CloudRain, color: "#0D9488", bg: "#CCFBF1" },
  { tipo: "direccion_incorrecta", label: "Dirección incorrecta", icon: MapPin, color: "#7C3AED", bg: "#EDE9FE" },
  { tipo: "otro", label: "Otra novedad", icon: MessageSquare, color: "#4B5563", bg: "#F3F4F6" },
];

export function MensajeroView({ nombre, onLogout }: MensajeroViewProps) {
  const [turnoActivo, setTurnoActivo] = useState(false);
  const [seleccionandoCliente, setSeleccionandoCliente] = useState(false);
  const [clientesDisponibles, setClientesDisponibles] = useState<string[]>([]);
  const [cliente, setCliente] = useState("");
  const [turnoInicioTs, setTurnoInicioTs] = useState<number | null>(null);
  const [coords, setCoords] = useState<UbicacionCoords | null>(null);
  const [errorUbicacion, setErrorUbicacion] = useState("");

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [vista, setVista] = useState<"activos" | "historial" | "rendimiento">("activos");
  const [formAbierto, setFormAbierto] = useState(false);
  const [destino, setDestino] = useState("");
  const [nota, setNota] = useState("");
  const [metodoPago, setMetodoPago] = useState<string | null>(null);
  const [foto, setFoto] = useState<string | null>(null);

  // Modal / panel de registro de novedades
  const [pedidoNovedadActivo, setPedidoNovedadActivo] = useState<number | null>(null);
  const [novedadSeleccionada, setNovedadSeleccionada] = useState<typeof OPCIONES_NOVEDADES[0] | null>(null);
  const [notaNovedad, setNotaNovedad] = useState("");
  const [guardandoNovedad, setGuardandoNovedad] = useState(false);

  const [rendimiento, setRendimiento] = useState<RendimientoData[]>([]);
  const [cargandoRendimiento, setCargandoRendimiento] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const idRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hora = (ts: number | null) =>
    ts
      ? new Date(ts).toLocaleTimeString("es-CO", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  const activos = pedidos.filter((p) => p.estado === "saliendo");
  const historial = pedidos.filter((p) => p.estado === "entregado");

  // Estimación en vivo de ruta según el destino escrito
  const estimacionRuta: EstimacionRuta = useMemo(() => {
    return calcularEstimacionEntrega(destino, coords);
  }, [destino, coords]);

  // Cargar pedidos guardados en sesión de este mensajero
  useEffect(() => {
    (async () => {
      const listaGuardada = await leerLista<Pedido>(`agilk-pedidos-locales:${nombre}`);
      if (listaGuardada && listaGuardada.length > 0) {
        setPedidos(listaGuardada);
        const maxId = Math.max(...listaGuardada.map((p) => p.id), 0);
        idRef.current = maxId + 1;
      }
    })();
  }, [nombre]);

  // Guardar estado local de pedidos
  useEffect(() => {
    if (pedidos.length > 0) {
      guardarLista(`agilk-pedidos-locales:${nombre}`, pedidos);
    }
  }, [pedidos, nombre]);

  async function abrirSelectorCliente() {
    const clientesObj = await leerClientes();
    const lista = Object.keys(clientesObj).filter((k) => clientesObj[k]?.tarifaHora !== undefined);
    setClientesDisponibles(lista);
    setSeleccionandoCliente(true);
  }

  function iniciarTurnoEn(c: string) {
    const ts = Date.now();
    setCliente(c);
    setTurnoInicioTs(ts);
    setTurnoActivo(true);
    setSeleccionandoCliente(false);
  }

  async function finalizarTurno() {
    if (activos.length > 0) return;
    const finTs = Date.now();
    const duracionMin = turnoInicioTs ? Math.max(1, Math.round((finTs - turnoInicioTs) / 60000)) : 1;
    setTurnoActivo(false);
    setCliente("");
    setTurnoInicioTs(null);
    if (turnoInicioTs) {
      await agregarTurno(nombre, {
        cliente,
        inicio: turnoInicioTs,
        fin: finTs,
        duracionMin,
      });
    }
    setReloadTick((t) => t + 1);
  }

  function manejarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setFoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  function crearPedido() {
    if (!destino.trim() || !metodoPago) return;
    const ts = Date.now();
    const nuevoPedido: Pedido = {
      id: idRef.current++,
      destino: destino.trim(),
      nota: nota.trim(),
      cliente: cliente || "Directo",
      metodoPago,
      foto,
      observacion: null,
      observacionTs: null,
      distanciaKm: estimacionRuta.distanciaKm,
      tiempoEstimadoMin: estimacionRuta.tiempoMin,
      novedades: [],
      estado: "saliendo",
      salidaTs: ts,
      entregaTs: null,
    };

    setPedidos((prev) => [nuevoPedido, ...prev]);
    setDestino("");
    setNota("");
    setMetodoPago(null);
    setFoto(null);
    setFormAbierto(false);
  }

  // Registro de novedades (Varado, esperando cliente, portería, etc.)
  async function confirmarRegistroNovedad() {
    if (!pedidoNovedadActivo || !novedadSeleccionada) return;
    setGuardandoNovedad(true);

    try {
      const pedido = pedidos.find((p) => p.id === pedidoNovedadActivo);
      const nuevaNov = await registrarNovedad({
        usuario: nombre,
        tipo: novedadSeleccionada.tipo,
        label: novedadSeleccionada.label,
        nota: notaNovedad.trim() || undefined,
        timestamp: Date.now(),
        cliente: pedido?.cliente || cliente,
        destino: pedido?.destino,
      });

      // Actualizar pedido en memoria
      setPedidos((prev) =>
        prev.map((p) => {
          if (p.id === pedidoNovedadActivo) {
            const novedadesActuales = p.novedades || [];
            return {
              ...p,
              observacion: novedadSeleccionada.label,
              observacionTs: Date.now(),
              novedades: [nuevaNov, ...novedadesActuales],
            };
          }
          return p;
        })
      );

      // Limpiar modal
      setPedidoNovedadActivo(null);
      setNovedadSeleccionada(null);
      setNotaNovedad("");
    } catch (err) {
      console.error("Error al registrar novedad:", err);
    } finally {
      setGuardandoNovedad(false);
    }
  }

  async function marcarEntregado(id: number) {
    const finTs = Date.now();
    const pedido = pedidos.find((p) => p.id === id);
    if (!pedido) return;
    const duracionMin = Math.max(1, Math.round((finTs - pedido.salidaTs) / 60000));

    setPedidos((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, estado: "entregado", entregaTs: finTs } : p
      )
    );

    await agregarEntrega(nombre, {
      destino: pedido.destino,
      cliente: pedido.cliente || cliente || "Directo",
      metodoPago: pedido.metodoPago,
      duracionMin,
      distanciaKm: pedido.distanciaKm,
      tiempoEstimadoMin: pedido.tiempoEstimadoMin,
      foto: pedido.foto,
      nota: pedido.nota,
      novedades: pedido.novedades,
      fecha: new Date(finTs).toISOString(),
    });
    setReloadTick((t) => t + 1);
  }

  // Tracking de ubicación en turno activo con salvaguarda
  useEffect(() => {
    if (!turnoActivo || typeof navigator === "undefined" || !navigator.geolocation) {
      if (turnoActivo && (!navigator || !navigator.geolocation)) {
        setErrorUbicacion("La geolocalización no está disponible en este navegador.");
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c: UbicacionCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          ts: Date.now(),
        };
        setCoords(c);
        setErrorUbicacion("");
        guardarUbicacion(nombre, c);
      },
      () => {
        setErrorUbicacion("Activa los permisos de ubicación para rastreo en tiempo real.");
      },
      { timeout: 8000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const c: UbicacionCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          ts: Date.now(),
        };
        setCoords(c);
        setErrorUbicacion("");
        guardarUbicacion(nombre, c);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setErrorUbicacion("Permiso de GPS no concedido. Habilita la ubicación.");
        } else {
          setErrorUbicacion("Buscando señal GPS...");
        }
      },
      { enableHighAccuracy: true, maximumAge: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [turnoActivo, nombre]);

  // Carga de rendimiento
  useEffect(() => {
    if (vista !== "rendimiento") return;
    let activo = true;
    setCargandoRendimiento(true);

    (async () => {
      const nombres = await leerLista<string>("agilk-mensajeros");
      if (nombre && !nombres.includes(nombre)) {
        nombres.push(nombre);
      }
      const datos: RendimientoData[] = [];
      for (const n of nombres) {
        const turnos = await leerLista<{ duracionMin: number }>(`agilk-turnos:${n}`);
        const entregas = await leerLista<{ duracionMin: number }>(`agilk-entregas:${n}`);
        const horas = turnos.reduce((s, t) => s + (t.duracionMin || 0), 0) / 60;
        const promedioMin = entregas.length
          ? entregas.reduce((s, e) => s + (e.duracionMin || 0), 0) / entregas.length
          : 0;
        datos.push({
          nombre: n,
          usuario: n,
          horas,
          cantEntregas: entregas.length,
          promedioMin,
        });
      }
      if (activo) {
        setRendimiento(datos);
        setCargandoRendimiento(false);
      }
    })();

    return () => {
      activo = false;
    };
  }, [vista, reloadTick, nombre]);

  return (
    <div style={shellStyle} id="mensajero-screen">
      <div style={phoneStyle} id="mensajero-card">
        {/* Cabecera */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Logo size={22} />
          <button
            id="mensajero-logout-btn"
            onClick={onLogout}
            style={iconBtn}
            title="Cerrar sesión"
          >
            <LogOut size={18} />
          </button>
        </div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: TOKENS.muted, marginTop: 2 }}>
          Mensajero: <span style={{ fontWeight: 600, color: TOKENS.ink }}>{nombre}</span>
        </div>

        {/* Estado de turno */}
        <div
          id="mensajero-turno-box"
          style={{
            marginTop: 16,
            borderRadius: 14,
            padding: 16,
            background: turnoActivo ? TOKENS.blueDeep : TOKENS.card,
            border: `1px solid ${turnoActivo ? TOKENS.blueDeep : TOKENS.line}`,
            transition: "all 0.2s ease",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div
                id="mensajero-turno-status-text"
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 600,
                  fontSize: 16,
                  color: turnoActivo ? "#fff" : TOKENS.ink,
                }}
              >
                {turnoActivo ? "Turno activo" : "Turno cerrado"}
              </div>
              {turnoActivo && (
                <div style={{ ...metaRow, color: "#B7C7EA" }}>
                  <Building2 size={12} />
                  {cliente || "Sin cliente específico"}
                </div>
              )}
              <div style={{ ...metaRow, color: turnoActivo ? "#B7C7EA" : TOKENS.muted }}>
                <Navigation size={12} />
                {turnoActivo ? "Compartiendo ubicación" : "Ubicación en pausa"}
              </div>
            </div>

            {turnoActivo ? (
              <button
                id="finalizar-turno-btn"
                onClick={finalizarTurno}
                disabled={activos.length > 0}
                style={{
                  ...ghostBtnOnDark,
                  opacity: activos.length > 0 ? 0.5 : 1,
                  cursor: activos.length > 0 ? "not-allowed" : "pointer",
                }}
                title={activos.length > 0 ? "Entrega los pedidos activos primero" : "Finalizar jornada"}
              >
                Fin de turno
              </button>
            ) : (
              !seleccionandoCliente && (
                <button
                  id="iniciar-turno-btn"
                  onClick={abrirSelectorCliente}
                  style={primaryBtnSm}
                >
                  Inicio turno
                </button>
              )
            )}
          </div>

          {!turnoActivo && seleccionandoCliente && (
            <div
              id="cliente-selector-box"
              style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}
            >
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: TOKENS.muted, fontWeight: 500 }}>
                Selecciona el cliente asignado para tu jornada:
              </div>
              {clientesDisponibles.length === 0 ? (
                <div style={{ ...emptyStyle, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E" }}>
                  No hay clientes registrados en la plataforma. Solicita al administrador registrar tus clientes para iniciar turno.
                </div>
              ) : (
                clientesDisponibles.map((c) => (
                  <button
                    key={c}
                    id={`select-cliente-${c.replace(/\s+/g, "-").toLowerCase()}`}
                    onClick={() => iniciarTurnoEn(c)}
                    style={{
                      ...listBtn,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center" }}>
                      <Building2 size={14} style={{ marginRight: 8, color: TOKENS.blue }} />
                      <strong style={{ fontWeight: 600 }}>{c}</strong>
                    </span>
                    <span style={{ fontSize: 11, color: TOKENS.muted }}>Seleccionar →</span>
                  </button>
                ))
              )}
              <button
                id="cancelar-seleccion-cliente-btn"
                onClick={() => setSeleccionandoCliente(false)}
                style={{ ...dashedBtn, width: "100%", justifyContent: "center", marginTop: 4 }}
              >
                Cancelar
              </button>
            </div>
          )}

          {turnoActivo && (
            <div
              id="gps-map-preview"
              style={{ marginTop: 14, borderRadius: 12, overflow: "hidden", background: "rgba(0,0,0,0.15)" }}
            >
              {coords ? (
                <iframe
                  id="mensajero-live-gps-iframe"
                  title="Ubicación en tiempo real"
                  width="100%"
                  height="140"
                  style={{ border: 0, display: "block" }}
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=16&output=embed`}
                />
              ) : (
                <div
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 12,
                    color: errorUbicacion ? "#FCA5A5" : "#B7C7EA",
                    padding: "16px",
                    textAlign: "center",
                  }}
                >
                  {errorUbicacion || "Obteniendo tu ubicación GPS…"}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Nuevo pedido botón */}
        {turnoActivo && !formAbierto && (
          <button
            id="open-register-order-btn"
            onClick={() => setFormAbierto(true)}
            style={{ ...primaryBtn, marginTop: 14 }}
          >
            <Plus size={16} style={{ marginRight: 6 }} />
            Registrar pedido
          </button>
        )}

        {/* Formulario nuevo pedido con búsqueda en Maps y cálculo de distancia / tiempo */}
        {formAbierto && (
          <div
            id="register-order-form"
            style={{
              ...cardStyle,
              marginTop: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              border: `1.5px solid ${TOKENS.blue}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Package size={16} color={TOKENS.blue} />
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14 }}>
                  Registrar Nuevo Pedido
                </span>
              </div>
              <X
                id="close-order-form-btn"
                size={16}
                style={{ cursor: "pointer", color: TOKENS.muted }}
                onClick={() => setFormAbierto(false)}
              />
            </div>

            {/* Input de dirección con cálculo de ruta */}
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: TOKENS.ink, marginBottom: 4, display: "block" }}>
                Dirección o punto de entrega:
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="order-destino-input"
                  value={destino}
                  onChange={(e) => setDestino(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && crearPedido()}
                  placeholder="Ej: Calle 85 # 11-53, Chapinero o CC Unicentro"
                  style={{ ...inputStyle, paddingRight: 32 }}
                  autoFocus
                />
                <MapPin
                  size={15}
                  color={destino ? TOKENS.blue : TOKENS.muted}
                  style={{ position: "absolute", right: 10, top: 12, pointerEvents: "none" }}
                />
              </div>
            </div>

            {/* Tarjeta de cálculo de distancia y tiempo estimado en Maps */}
            {destino.trim().length > 2 && (
              <div
                id="maps-route-estimator-card"
                style={{
                  background: "#F0F5FF",
                  borderRadius: 10,
                  padding: "10px 12px",
                  border: "1px solid #C7D9FB",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Compass size={14} color={TOKENS.blue} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: TOKENS.blueDeep }}>
                      {estimacionRuta.distanciaKm} km · ~{estimacionRuta.tiempoMin} min
                    </span>
                  </div>
                  <span style={{ fontSize: 10.5, color: TOKENS.blue, fontWeight: 500 }}>
                    Cálculo estimado
                  </span>
                </div>

                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <a
                    href={estimacionRuta.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    id="open-google-maps-btn"
                    style={{
                      flex: 1,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      padding: "6px 8px",
                      borderRadius: 6,
                      background: "#fff",
                      border: "1px solid #C7D9FB",
                      fontSize: 11,
                      fontWeight: 600,
                      color: TOKENS.blueDeep,
                      textDecoration: "none",
                    }}
                  >
                    <ExternalLink size={12} /> Google Maps
                  </a>
                  <a
                    href={estimacionRuta.wazeUrl}
                    target="_blank"
                    rel="noreferrer"
                    id="open-waze-btn"
                    style={{
                      flex: 1,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      padding: "6px 8px",
                      borderRadius: 6,
                      background: "#fff",
                      border: "1px solid #C7D9FB",
                      fontSize: 11,
                      fontWeight: 600,
                      color: TOKENS.blueDeep,
                      textDecoration: "none",
                    }}
                  >
                    <Navigation size={12} /> Waze
                  </a>
                </div>
              </div>
            )}

            <input
              id="order-nota-input"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && crearPedido()}
              placeholder="Nota u observaciones (opcional)"
              style={inputStyle}
            />

            <input
              id="order-photo-file-input"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={manejarFoto}
              style={{ display: "none" }}
            />

            {foto ? (
              <div style={{ position: "relative", width: 90 }}>
                <img
                  src={foto}
                  alt="Pedido"
                  style={{
                    width: 90,
                    height: 90,
                    objectFit: "cover",
                    borderRadius: 10,
                  }}
                />
                <button
                  id="remove-order-photo-btn"
                  onClick={() => setFoto(null)}
                  style={fotoRemoveBtn}
                  type="button"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <button
                id="take-photo-btn"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={dashedBtn}
              >
                <Camera size={15} style={{ marginRight: 6 }} />
                Tomar foto del pedido
              </button>
            )}

            <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: TOKENS.muted, marginTop: 2 }}>
              Método de pago:
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {METODOS.map((m) => {
                const Icon = m.icon;
                const activoM = metodoPago === m.id;
                return (
                  <button
                    key={m.id}
                    id={`metodo-pago-${m.id}`}
                    type="button"
                    onClick={() => setMetodoPago(m.id)}
                    style={{
                      ...metodoBtn,
                      background: activoM ? TOKENS.blue : "#fff",
                      color: activoM ? "#fff" : TOKENS.ink,
                      borderColor: activoM ? TOKENS.blue : TOKENS.line,
                    }}
                  >
                    <Icon size={14} style={{ marginRight: 5 }} />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <button
              id="submit-order-saliendo-btn"
              onClick={crearPedido}
              disabled={!destino.trim() || !metodoPago}
              style={{
                ...primaryBtnSm,
                marginTop: 4,
                opacity: !destino.trim() || !metodoPago ? 0.5 : 1,
              }}
            >
              Marcar saliendo ({estimacionRuta.distanciaKm} km)
            </button>
          </div>
        )}

        {/* Tabs */}
        <div style={tabsRow} id="mensajero-tabs">
          {[
            ["activos", `Activos (${activos.length})`],
            ["historial", `Entregados (${historial.length})`],
            ["rendimiento", "Rendimiento"],
          ].map(([key, label]) => (
            <button
              key={key}
              id={`tab-${key}`}
              onClick={() => setVista(key as any)}
              style={tabBtn(vista === key)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Listado de pedidos activos e historial */}
        {vista !== "rendimiento" && (
          <div
            id="pedidos-list-container"
            style={{
              marginTop: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              paddingBottom: 8,
            }}
          >
            {(vista === "activos" ? activos : historial).length === 0 && (
              <div style={emptyStyle} id="empty-pedidos-message">
                {vista === "activos"
                  ? turnoActivo
                    ? "Sin pedidos activos en ruta. Registra uno para empezar."
                    : "Inicia turno para registrar pedidos."
                  : "Aún no hay entregas registradas en esta sesión."}
              </div>
            )}

            {(vista === "activos" ? activos : historial).map((p) => {
              const MetodoIcon = METODOS.find((m) => m.id === p.metodoPago)?.icon || Banknote;
              const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.destino)}`;
              const wazeUrl = `https://waze.com/ul?q=${encodeURIComponent(p.destino)}&navigate=yes`;

              return (
                <div key={p.id} id={`pedido-item-${p.id}`} style={cardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      {p.foto ? (
                        <img
                          src={p.foto}
                          alt="Comprobante"
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: 8,
                            objectFit: "cover",
                            marginTop: 2,
                          }}
                        />
                      ) : (
                        <div className="bg-[#123E8F]/10 p-2.5 rounded-lg">
                          <Package size={20} color={TOKENS.blue} />
                        </div>
                      )}
                      <div>
                        <div
                          style={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 600,
                            fontSize: 14,
                            color: TOKENS.ink,
                          }}
                        >
                          {p.destino}
                        </div>
                        {p.nota && (
                          <div
                            style={{
                              fontFamily: "'Inter', sans-serif",
                              fontSize: 12,
                              color: TOKENS.muted,
                              marginTop: 2,
                            }}
                          >
                            {p.nota}
                          </div>
                        )}
                        <div style={metaRow}>
                          <Clock size={11} />
                          Salió {hora(p.salidaTs)}
                          {p.entregaTs ? ` · Entregado ${hora(p.entregaTs)}` : ""}
                          {p.distanciaKm ? ` · ${p.distanciaKm} km (~${p.tiempoEstimadoMin || 15}m)` : ""}
                        </div>
                        <div style={metaRow}>
                          <MetodoIcon size={11} />
                          {METODOS.find((m) => m.id === p.metodoPago)?.label}
                          {p.cliente && (
                            <span style={{ marginLeft: 6, color: TOKENS.blue }}>· {p.cliente}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <StatusPill estado={p.estado} />
                  </div>

                  {/* Acciones de Navegación GPS en pedidos activos */}
                  {p.estado === "saliendo" && (
                    <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        id={`nav-maps-btn-${p.id}`}
                        style={{
                          flex: 1,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 4,
                          padding: "6px 8px",
                          borderRadius: 6,
                          background: "#F3F5F9",
                          border: "1px solid #E5E7EB",
                          fontSize: 11,
                          fontWeight: 600,
                          color: TOKENS.ink,
                          textDecoration: "none",
                        }}
                      >
                        <MapPin size={12} color={TOKENS.blue} /> Google Maps
                      </a>
                      <a
                        href={wazeUrl}
                        target="_blank"
                        rel="noreferrer"
                        id={`nav-waze-btn-${p.id}`}
                        style={{
                          flex: 1,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 4,
                          padding: "6px 8px",
                          borderRadius: 6,
                          background: "#F3F5F9",
                          border: "1px solid #E5E7EB",
                          fontSize: 11,
                          fontWeight: 600,
                          color: TOKENS.ink,
                          textDecoration: "none",
                        }}
                      >
                        <Navigation size={12} color="#0D9488" /> Waze
                      </a>
                    </div>
                  )}

                  {/* Historial de Novedades registradas para este pedido */}
                  {p.novedades && p.novedades.length > 0 && (
                    <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 4 }}>
                        <AlertTriangle size={12} color="#D97706" /> Registro de Novedades:
                      </div>
                      {p.novedades.map((nov) => (
                        <div
                          key={nov.id}
                          style={{
                            background: "#FFFBEB",
                            border: "1px solid #FDE68A",
                            borderRadius: 6,
                            padding: "6px 8px",
                            fontSize: 11.5,
                            color: "#92400E",
                          }}
                        >
                          <strong>{nov.label}</strong> · {nov.fechaLegible}
                          {nov.nota && <div style={{ fontSize: 11, color: "#78350F", marginTop: 2 }}>"{nov.nota}"</div>}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Apartado de Novedades en ruta cuando está saliendo */}
                  {p.estado === "saliendo" && (
                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 10,
                        borderTop: `1px dashed ${TOKENS.line}`,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: TOKENS.ink, display: "flex", alignItems: "center", gap: 4 }}>
                          <AlertTriangle size={12} color={TOKENS.blue} />
                          Novedades / Incidencias en Ruta:
                        </span>
                        <span style={{ fontSize: 10.5, color: TOKENS.muted }}>
                          Toca para reportar
                        </span>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                        {OPCIONES_NOVEDADES.slice(0, 4).map((opc) => {
                          const Icon = opc.icon;
                          return (
                            <button
                              key={opc.tipo}
                              id={`btn-novedad-${p.id}-${opc.tipo}`}
                              type="button"
                              onClick={() => {
                                setPedidoNovedadActivo(p.id);
                                setNovedadSeleccionada(opc);
                              }}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "6px 8px",
                                borderRadius: 6,
                                background: opc.bg,
                                border: `1px solid ${opc.color}30`,
                                color: opc.color,
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: "pointer",
                                textAlign: "left",
                              }}
                            >
                              <Icon size={13} />
                              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {opc.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        {OPCIONES_NOVEDADES.slice(4).map((opc) => {
                          const Icon = opc.icon;
                          return (
                            <button
                              key={opc.tipo}
                              id={`btn-novedad-${p.id}-${opc.tipo}`}
                              type="button"
                              onClick={() => {
                                setPedidoNovedadActivo(p.id);
                                setNovedadSeleccionada(opc);
                              }}
                              style={{
                                flex: 1,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 4,
                                padding: "5px 6px",
                                borderRadius: 6,
                                background: opc.bg,
                                border: `1px solid ${opc.color}30`,
                                color: opc.color,
                                fontSize: 10.5,
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              <Icon size={12} />
                              <span>{opc.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        id={`btn-entregar-${p.id}`}
                        onClick={() => marcarEntregado(p.id)}
                        style={{ ...primaryBtnSm, width: "100%", marginTop: 12, padding: "10px", fontSize: 13 }}
                      >
                        <CheckCircle2 size={15} style={{ marginRight: 6 }} />
                        Marcar pedido como entregado
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Rendimiento */}
        {vista === "rendimiento" && (
          <div
            id="rendimiento-container"
            style={{
              marginTop: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              paddingBottom: 8,
            }}
          >
            {cargandoRendimiento && <div style={emptyStyle}>Cargando métricas...</div>}
            {!cargandoRendimiento && rendimiento.length === 0 && (
              <div style={emptyStyle}>Aún no hay datos de turnos o entregas.</div>
            )}
            {!cargandoRendimiento &&
              rendimiento.map((r) => (
                <div key={r.nombre} id={`rendimiento-card-${r.nombre}`} style={cardStyle}>
                  <div style={cardTitle}>
                    <BarChart3 size={15} color={TOKENS.blue} />
                    <span>{r.nombre}</span>
                    {r.nombre === nombre && (
                      <span
                        style={{
                          fontSize: 11,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: TOKENS.greenBg,
                          color: TOKENS.green,
                          fontWeight: 600,
                        }}
                      >
                        Tú
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
                    <Metric label="Horas trabajadas" valor={`${r.horas.toFixed(1)} h`} />
                    <Metric label="Entregas" valor={r.cantEntregas} />
                    <Metric label="Prom. por entrega" valor={`${Math.round(r.promedioMin)} min`} />
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL / DIALOGO DE CONFIRMACIÓN DE NOVEDAD               */}
        {/* ======================================================== */}
        {pedidoNovedadActivo && novedadSeleccionada && (
          <div
            id="modal-confirmar-novedad-backdrop"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              zIndex: 9999,
            }}
          >
            <div
              id="modal-confirmar-novedad-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 20,
                width: "100%",
                maxWidth: 380,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      background: novedadSeleccionada.bg,
                      color: novedadSeleccionada.color,
                      padding: 6,
                      borderRadius: 8,
                    }}
                  >
                    <novedadSeleccionada.icon size={18} />
                  </div>
                  <strong style={{ fontSize: 14, color: TOKENS.ink }}>
                    Reportar Novedad
                  </strong>
                </div>
                <X
                  size={18}
                  style={{ cursor: "pointer", color: TOKENS.muted }}
                  onClick={() => {
                    setPedidoNovedadActivo(null);
                    setNovedadSeleccionada(null);
                    setNotaNovedad("");
                  }}
                />
              </div>

              <div
                style={{
                  background: novedadSeleccionada.bg,
                  border: `1px solid ${novedadSeleccionada.color}40`,
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontSize: 13,
                  fontWeight: 600,
                  color: novedadSeleccionada.color,
                }}
              >
                {novedadSeleccionada.label}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: TOKENS.muted, marginBottom: 4, display: "block" }}>
                  Detalle o nota adicional (opcional):
                </label>
                <textarea
                  id="nota-novedad-input"
                  value={notaNovedad}
                  onChange={(e) => setNotaNovedad(e.target.value)}
                  placeholder="Ej: Llevo 10 minutos esperando en la reja, no abren el citófono..."
                  rows={3}
                  style={{
                    ...inputStyle,
                    width: "100%",
                    resize: "none",
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 12.5,
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  id="cancelar-novedad-btn"
                  onClick={() => {
                    setPedidoNovedadActivo(null);
                    setNovedadSeleccionada(null);
                    setNotaNovedad("");
                  }}
                  style={{
                    ...dashedBtn,
                    flex: 1,
                    justifyContent: "center",
                    padding: "9px",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  id="confirmar-guardar-novedad-btn"
                  onClick={confirmarRegistroNovedad}
                  disabled={guardandoNovedad}
                  style={{
                    ...primaryBtn,
                    flex: 1,
                    justifyContent: "center",
                    padding: "9px",
                    background: novedadSeleccionada.color,
                    borderColor: novedadSeleccionada.color,
                    opacity: guardandoNovedad ? 0.7 : 1,
                  }}
                >
                  {guardandoNovedad ? "Guardando…" : "Guardar novedad"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
