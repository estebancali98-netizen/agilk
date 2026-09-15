import React, { useState, useRef, useEffect } from "react";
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
  RotateCcw,
} from "lucide-react";
import { Pedido, RendimientoData, UbicacionCoords } from "../types";
import {
  Logo,
  StatusPill,
  Metric,
  TOKENS,
  METODOS,
  OBSERVACIONES,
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
  obsBtn,
} from "./Common";
import {
  leerClientes,
  agregarTurno,
  agregarEntrega,
  guardarUbicacion,
  leerLista,
} from "../services/storage";

interface MensajeroViewProps {
  nombre: string;
  onLogout: () => void;
}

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

  async function abrirSelectorCliente() {
    const clientesObj = await leerClientes();
    setClientesDisponibles(Object.keys(clientesObj));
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
    setPedidos((prev) => [
      {
        id: idRef.current++,
        destino: destino.trim(),
        nota: nota.trim(),
        cliente,
        metodoPago,
        foto,
        observacion: null,
        observacionTs: null,
        estado: "saliendo",
        salidaTs: ts,
        entregaTs: null,
      },
      ...prev,
    ]);
    setDestino("");
    setNota("");
    setMetodoPago(null);
    setFoto(null);
    setFormAbierto(false);
  }

  function marcarObservacion(id: number, texto: string) {
    setPedidos((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              observacion: p.observacion === texto ? null : texto,
              observacionTs: p.observacion === texto ? null : Date.now(),
            }
          : p
      )
    );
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
      cliente: pedido.cliente || "Directo",
      metodoPago: pedido.metodoPago,
      duracionMin,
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

    // Intentar una primera lectura rápida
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
        // Fallback simulado o aviso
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
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, color: TOKENS.muted }}>
                ¿Con qué cliente vas a trabajar?
              </div>
              {clientesDisponibles.length === 0 && (
                <div style={emptyStyle}>
                  El administrador aún no ha creado clientes. Puedes iniciar como general.
                </div>
              )}
              {clientesDisponibles.map((c) => (
                <button
                  key={c}
                  id={`select-cliente-${c.replace(/\s+/g, "-").toLowerCase()}`}
                  onClick={() => iniciarTurnoEn(c)}
                  style={listBtn}
                >
                  <Building2 size={14} style={{ marginRight: 8, verticalAlign: -2 }} />
                  {c}
                </button>
              ))}
              <button
                id="iniciar-sin-cliente-btn"
                onClick={() => iniciarTurnoEn("General")}
                style={{ ...listBtn, borderColor: TOKENS.blue, color: TOKENS.blue }}
              >
                + Iniciar con cliente General / Directo
              </button>
              <button
                id="cancelar-seleccion-cliente-btn"
                onClick={() => setSeleccionandoCliente(false)}
                style={{ ...dashedBtn, width: "100%", justifyContent: "center" }}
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
                  height="150"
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

        {/* Nuevo pedido boton */}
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

        {/* Formulario nuevo pedido */}
        {formAbierto && (
          <div
            id="register-order-form"
            style={{
              ...cardStyle,
              marginTop: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 14 }}>
                Nuevo pedido
              </span>
              <X
                id="close-order-form-btn"
                size={16}
                style={{ cursor: "pointer", color: TOKENS.muted }}
                onClick={() => setFormAbierto(false)}
              />
            </div>

            <input
              id="order-destino-input"
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && crearPedido()}
              placeholder="Dirección o punto de entrega"
              style={inputStyle}
              autoFocus
            />
            <input
              id="order-nota-input"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && crearPedido()}
              placeholder="Nota (opcional)"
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
              Marcar saliendo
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
                    ? "Sin pedidos activos. Registra uno para empezar."
                    : "Inicia turno para registrar pedidos."
                  : "Aún no hay entregas registradas en esta sesión."}
              </div>
            )}

            {(vista === "activos" ? activos : historial).map((p) => {
              const MetodoIcon = METODOS.find((m) => m.id === p.metodoPago)?.icon || Banknote;
              return (
                <div key={p.id} id={`pedido-item-${p.id}`} style={cardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      {p.foto ? (
                        <img
                          src={p.foto}
                          alt="Comprobante"
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 8,
                            objectFit: "cover",
                            marginTop: 2,
                          }}
                        />
                      ) : (
                        <div className="bg-[#123E8F]/10 p-2 rounded-lg">
                          <Package size={18} color={TOKENS.blue} />
                        </div>
                      )}
                      <div>
                        <div
                          style={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 600,
                            fontSize: 13.5,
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
                        </div>
                        <div style={metaRow}>
                          <MetodoIcon size={11} />
                          {METODOS.find((m) => m.id === p.metodoPago)?.label}
                        </div>
                      </div>
                    </div>
                    <StatusPill estado={p.estado} />
                  </div>

                  {p.estado === "saliendo" && (
                    <>
                      {p.observacion && (
                        <div style={observacionChip} id={`obs-chip-${p.id}`}>
                          <AlertTriangle size={11} style={{ marginRight: 4 }} />
                          {p.observacion} · {hora(p.observacionTs)}
                        </div>
                      )}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                        {OBSERVACIONES.map((o) => (
                          <button
                            key={o}
                            id={`btn-obs-${p.id}-${o.replace(/\s+/g, "-").toLowerCase()}`}
                            onClick={() => marcarObservacion(p.id, o)}
                            style={obsBtn(p.observacion === o)}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                      <button
                        id={`btn-entregar-${p.id}`}
                        onClick={() => marcarEntregado(p.id)}
                        style={{ ...primaryBtnSm, width: "100%", marginTop: 10 }}
                      >
                        <CheckCircle2 size={14} style={{ marginRight: 6 }} />
                        Marcar entregado
                      </button>
                    </>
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
      </div>
    </div>
  );
}
