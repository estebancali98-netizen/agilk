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
  ShieldAlert,
  RotateCcw,
  CreditCard,
  Eye,
  Check,
  Search,
  Download,
  FileText,
  Share2,
  Send,
  Smartphone,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Pedido, UbicacionCoords, TipoNovedad } from "../types";
import {
  Logo,
  StatusPill,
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
  metaRow,
  emptyStyle,
  fotoRemoveBtn,
  tabsRow,
  tabBtn,
  CopyrightFooter,
} from "./Common";
import {
  leerClientes,
  agregarTurno,
  agregarEntrega,
  guardarUbicacion,
  guardarLista,
  registrarNovedad,
  guardarTurnoActivo,
  suscribirTurnoActivo,
  suscribirListaAppData,
  suscribirObjetoAppData,
  leerConfiguracionFotos,
  leerPedidosComercio,
  actualizarPedidoComercio,
} from "../services/storage";
import { comprimirImagen } from "../utils/imageCompressor";
import { calcularEstimacionEntrega, EstimacionRuta } from "../utils/geoUtils";
import { LiveGPSMap } from "./LiveGPSMap";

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
  const [pasoIniciarTurno, setPasoIniciarTurno] = useState<"cliente" | "foto">("cliente");
  const [clienteSeleccionadoTemp, setClienteSeleccionadoTemp] = useState("");
  const [fotoPuntoTemp, setFotoPuntoTemp] = useState<string | null>(null);
  const [errorFotoPunto, setErrorFotoPunto] = useState("");
  const [iniciandoTurno, setIniciandoTurno] = useState(false);
  const [exigirFotoPunto, setExigirFotoPunto] = useState(false);

  const [clientesDisponibles, setClientesDisponibles] = useState<Record<string, { tarifaHora: number, direccion?: string }>>({});
  const [cliente, setCliente] = useState("");
  const [turnoInicioTs, setTurnoInicioTs] = useState<number | null>(null);
  const [fotoPunto, setFotoPunto] = useState<string | null>(null);
  const [coords, setCoords] = useState<UbicacionCoords | null>(null);
  const [errorUbicacion, setErrorUbicacion] = useState("");

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [vista, setVista] = useState<"activos" | "historial">("activos");
  const [formAbierto, setFormAbierto] = useState(false);
  const [destino, setDestino] = useState("");
  const [nota, setNota] = useState("");
  const [metodoPago, setMetodoPago] = useState<string | null>(null);
  const [foto, setFoto] = useState<string | null>(null);
  const [fotoDatafono, setFotoDatafono] = useState<string | null>(null);
  const [cantidadPedidos, setCantidadPedidos] = useState<number>(1);

  // Modal para ver fotos ampliadas (Voucher datáfono, foto pedido, foto punto)
  const [fotoModal, setFotoModal] = useState<{
    titulo: string;
    url: string;
    detalle?: string;
  } | null>(null);

  // Confirmación al intentar salir con turno activo
  const [modalConfirmarSalida, setModalConfirmarSalida] = useState(false);
  const [modalFinTurnoExitoso, setModalFinTurnoExitoso] = useState<{
    duracionMin: number;
    cliente: string;
    entregasTotal: number;
  } | null>(null);

  // Modal / panel de registro de novedades
  const [pedidoNovedadActivo, setPedidoNovedadActivo] = useState<number | null>(null);
  const [novedadSeleccionada, setNovedadSeleccionada] = useState<typeof OPCIONES_NOVEDADES[0] | null>(null);
  const [notaNovedad, setNotaNovedad] = useState("");
  const [guardandoNovedad, setGuardandoNovedad] = useState(false);

  // Búsqueda dinámica y filtros operativos
  const [busqueda, setBusqueda] = useState("");
  const [filtroPago, setFiltroPago] = useState<string>("todos");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "activos" | "entregados" | "novedades">("todos");
  const [toastExito, setToastExito] = useState<string | null>(null);

  function mostrarToast(msg: string) {
    setToastExito(msg);
    setTimeout(() => setToastExito(null), 3500);
  }

  const [reloadTick, setReloadTick] = useState(0);

  const idRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fotoPuntoInputRef = useRef<HTMLInputElement | null>(null);
  const fotoDatafonoInputRef = useRef<HTMLInputElement | null>(null);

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
    const direccionOrigen = cliente && clientesDisponibles[cliente]?.direccion 
      ? clientesDisponibles[cliente].direccion 
      : undefined;
    return calcularEstimacionEntrega(destino, coords, direccionOrigen);
  }, [destino, coords, cliente, clientesDisponibles]);

  // Métricas en tiempo real de la jornada para el mensajero
  const metricasJornada = useMemo(() => {
    const entregados = pedidos.filter((p) => p.estado === "entregado");
    const activosCount = pedidos.filter((p) => p.estado === "saliendo").length;
    const conNovedadCount = pedidos.filter((p) => p.observacion || (p.novedades && p.novedades.length > 0)).length;

    let tiempoTotalMin = 0;
    let efectivoCount = 0;
    let datafonoCount = 0;
    let transferenciaCount = 0;

    entregados.forEach((p) => {
      if (p.salidaTs && p.entregaTs) {
        tiempoTotalMin += Math.max(1, Math.round((p.entregaTs - p.salidaTs) / 60000));
      } else {
        tiempoTotalMin += 20;
      }
      if (p.metodoPago === "efectivo") efectivoCount++;
      else if (p.metodoPago === "datafono") datafonoCount++;
      else if (p.metodoPago === "transferencia") transferenciaCount++;
    });

    const tiempoPromedioMin = entregados.length > 0 ? Math.round(tiempoTotalMin / entregados.length) : 0;

    return {
      totalPedidos: pedidos.length,
      activosCount,
      entregadosCount: entregados.length,
      conNovedadCount,
      tiempoPromedioMin,
      efectivoCount,
      datafonoCount,
      transferenciaCount,
    };
  }, [pedidos]);

  // Lista filtrada por búsqueda, estado y método de pago
  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      // Filtro de pestaña principal
      if (vista === "activos" && p.estado !== "saliendo") return false;
      if (vista === "historial" && p.estado !== "entregado") return false;

      // Filtro adicional por tipo
      if (filtroTipo === "con_novedad" && !p.observacion && (!p.novedades || p.novedades.length === 0)) {
        return false;
      }

      // Filtro por método de pago
      if (filtroPago !== "todos" && p.metodoPago !== filtroPago) {
        return false;
      }

      // Filtro de texto libre
      if (!busqueda.trim()) return true;
      const q = busqueda.toLowerCase().trim();
      const coincideDestino = p.destino.toLowerCase().includes(q);
      const coincideNota = (p.nota || "").toLowerCase().includes(q);
      const coincideCliente = (p.cliente || "").toLowerCase().includes(q);
      const coincideObs = (p.observacion || "").toLowerCase().includes(q);

      return coincideDestino || coincideNota || coincideCliente || coincideObs;
    });
  }, [pedidos, vista, filtroTipo, filtroPago, busqueda]);

  // Exportar entregas a CSV
  function exportarTurnoCSV() {
    if (pedidos.length === 0) {
      alert("No hay pedidos registrados en tu turno.");
      return;
    }
    const headers = ["ID", "Destino", "Cliente", "Metodo_Pago", "Estado", "Salida", "Entrega", "Duracion_Min", "Nota", "Novedad"];
    const rows = pedidos.map((p) => {
      const horaSalida = hora(p.salidaTs);
      const horaEntrega = hora(p.entregaTs);
      const durMin = p.salidaTs && p.entregaTs ? Math.round((p.entregaTs - p.salidaTs) / 60000) : "";
      return [
        p.id,
        `"${p.destino.replace(/"/g, '""')}"`,
        `"${(p.cliente || "").replace(/"/g, '""')}"`,
        p.metodoPago,
        p.estado,
        `"${horaSalida}"`,
        `"${horaEntrega}"`,
        durMin,
        `"${(p.nota || "").replace(/"/g, '""')}"`,
        `"${(p.observacion || "").replace(/"/g, '""')}"`,
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Mi_Turno_${nombre}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    mostrarToast("Entregas exportadas a CSV con éxito");
  }

  // Generar reporte de liquidación / cuadre en PDF para el mensajero
  function exportarLiquidacionPDF() {
    if (pedidos.length === 0) {
      alert("No hay entregas registradas para generar liquidación.");
      return;
    }

    const doc = new jsPDF();
    const hoyStr = new Date().toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" });

    // Cabecera Ágil-K
    doc.setFillColor(18, 62, 143);
    doc.rect(0, 0, 210, 26, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("ÁGIL-K · LIQUIDACIÓN INDIVIDUAL DE TURNO", 14, 17);

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${hoyStr}`, 155, 17);

    // Datos del mensajero
    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`Mensajero: ${nombre}`, 14, 36);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.text(`Sede / Cliente Asignado: ${cliente || "Directo / Multisede"} | Turno: ${turnoActivo ? "Activo en curso" : "Cerrado"}`, 14, 42);

    // Resumen métricas
    doc.setFillColor(243, 245, 249);
    doc.setDrawColor(225, 230, 239);
    doc.roundedRect(14, 48, 182, 20, 3, 3, "FD");

    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(`Total Entregas: ${metricasJornada.entregadosCount}`, 20, 58);
    doc.text(`En Ruta: ${metricasJornada.activosCount}`, 70, 58);
    doc.text(`Tiempo Promedio: ${metricasJornada.tiempoPromedioMin} min`, 110, 58);
    doc.text(`Novedades: ${metricasJornada.conNovedadCount}`, 160, 58);

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.text(`Efectivo: ${metricasJornada.efectivoCount} entregas  |  Datáfono: ${metricasJornada.datafonoCount} entregas  |  Transferencia: ${metricasJornada.transferenciaCount} entregas`, 20, 64);

    // Tabla de entregas
    let y = 78;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(10, 40, 97);
    doc.text("#", 14, y);
    doc.text("Salida", 22, y);
    doc.text("Entrega", 36, y);
    doc.text("Destino", 52, y);
    doc.text("Cliente / Sede", 115, y);
    doc.text("Pago", 160, y);
    doc.text("Estado", 185, y);

    doc.setDrawColor(18, 62, 143);
    doc.line(14, y + 2, 196, y + 2);
    y += 7;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 24, 39);

    pedidos.forEach((p, idx) => {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(`${idx + 1}`, 14, y);
      doc.text(hora(p.salidaTs) || "-", 22, y);
      doc.text(hora(p.entregaTs) || "-", 36, y);
      doc.text(p.destino.slice(0, 32), 52, y);
      doc.text((p.cliente || "Directo").slice(0, 22), 115, y);
      doc.text(p.metodoPago.toUpperCase().slice(0, 10), 160, y);
      doc.text(p.estado.toUpperCase().slice(0, 10), 185, y);
      y += 6;
    });

    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("Ágil-K Logística · © Juan Esteban Rodríguez Ariza · Cali, Colombia", 14, 290);

    doc.save(`Liquidacion_${nombre}_${new Date().toISOString().slice(0, 10)}.pdf`);
    mostrarToast("Liquidación en PDF generada exitosamente");
  }

  // Compartir resumen de entregas por WhatsApp
  function compartirResumenWhatsApp() {
    const texto = encodeURIComponent(
      `🛵 *REPORTE DE TURNO · ÁGIL-K*\n` +
      `👤 *Mensajero:* ${nombre}\n` +
      `🏢 *Sede/Cliente:* ${cliente || "General"}\n` +
      `📅 *Fecha:* ${new Date().toLocaleDateString("es-CO")}\n\n` +
      `📦 *Total Pedidos:* ${metricasJornada.totalPedidos}\n` +
      `✅ *Entregas Completadas:* ${metricasJornada.entregadosCount}\n` +
      `⏳ *En Ruta Actualmente:* ${metricasJornada.activosCount}\n` +
      `⚡ *Tiempo Promedio:* ${metricasJornada.tiempoPromedioMin} min\n` +
      `💵 *Efectivo:* ${metricasJornada.efectivoCount} pedidos\n` +
      `💳 *Datáfono:* ${metricasJornada.datafonoCount} pedidos\n` +
      `📲 *Transferencia:* ${metricasJornada.transferenciaCount} pedidos\n` +
      (metricasJornada.conNovedadCount > 0 ? `⚠️ *Novedades Reportadas:* ${metricasJornada.conNovedadCount}\n` : "") +
      `\n¡Gracias por tu jornada!`
    );
    window.open(`https://wa.me/?text=${texto}`, "_blank");
  }

  // Avisar al cliente o destinatario por WhatsApp
  function contactarClienteWhatsApp(p: Pedido) {
    const texto = encodeURIComponent(
      `¡Hola! 👋 Te saluda tu mensajero *${nombre}* de Ágil-K 🛵.\n` +
      `Voy en camino con tu entrega de *${p.cliente || "nuestra sede"}* hacia:\n` +
      `📍 ${p.destino}\n` +
      `💳 Método de pago: ${p.metodoPago.toUpperCase()}\n` +
      `Estaré llegando en aproximadamente ${p.tiempoEstimadoMin || 15} minutos. ¡Cualquier indicación quedo atento!`
    );
    window.open(`https://wa.me/?text=${texto}`, "_blank");
  }

  // Sincronización en tiempo real con Firebase Firestore
  useEffect(() => {
    // 1. Suscripción al turno activo del mensajero en Firestore
    const unsubTurno = suscribirTurnoActivo(nombre, (turnoRemoto) => {
      if (turnoRemoto && turnoRemoto.activo) {
        setTurnoActivo(true);
        setCliente(turnoRemoto.cliente);
        setTurnoInicioTs(turnoRemoto.inicio);
        setFotoPunto(turnoRemoto.fotoPunto || null);
      } else {
        setTurnoActivo(false);
        setCliente("");
        setTurnoInicioTs(null);
        setFotoPunto(null);
      }
    });

    // 2. Suscripción a pedidos del mensajero en Firestore
    const unsubPedidos = suscribirListaAppData<Pedido>(
      `agilk-pedidos-locales:${nombre}`,
      (listaRemota) => {
        if (listaRemota && Array.isArray(listaRemota)) {
          setPedidos(listaRemota);
          const maxId = Math.max(...listaRemota.map((p) => p.id), 0);
          idRef.current = Math.max(idRef.current, maxId + 1);
        }
      }
    );

    // 3. Suscripción a clientes comerciales registrados
    const unsubClientes = suscribirObjetoAppData<Record<string, { tarifaHora: number, direccion?: string }>>(
      "agilk-clientes",
      (clientesRemotos) => {
        if (clientesRemotos) {
          setClientesDisponibles(clientesRemotos);
        }
      }
    );

    return () => {
      unsubTurno();
      unsubPedidos();
      unsubClientes();
    };
  }, [nombre]);

  async function abrirSelectorCliente() {
    const [clientesObj, configFotos] = await Promise.all([
      leerClientes(),
      leerConfiguracionFotos(),
    ]);
    setClientesDisponibles(clientesObj || {});
    setExigirFotoPunto(configFotos.exigirFotoTurno || false);
    setPasoIniciarTurno("cliente");
    setClienteSeleccionadoTemp("");
    setFotoPuntoTemp(null);
    setErrorFotoPunto("");
    setSeleccionandoCliente(true);
  }

  function seleccionarClienteParaTurno(c: string) {
    setClienteSeleccionadoTemp(c);
    setFotoPuntoTemp(null);
    setErrorFotoPunto("");
    setPasoIniciarTurno("foto");
  }

  async function manejarFotoPunto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const comprimida = await comprimirImagen(file, 480, 0.5);
      if (comprimida) {
        setFotoPuntoTemp(comprimida);
        setErrorFotoPunto("");
      } else {
        setErrorFotoPunto("Error al procesar la foto. Intenta tomarla de nuevo o baja la resolución de tu cámara.");
      }
    } catch {
      setErrorFotoPunto("Error en memoria al comprimir la foto. Intenta cerrar otras apps o bajar la resolución.");
    }
  }

  async function confirmarInicioTurno() {
    if (!clienteSeleccionadoTemp) {
      setPasoIniciarTurno("cliente");
      return;
    }
    const cfgFotos = await leerConfiguracionFotos();
    if (cfgFotos.exigirFotoTurno && !fotoPuntoTemp) {
      setErrorFotoPunto("Es obligatorio tomar la fotografía del punto / sede para iniciar turno.");
      return;
    }

    setIniciandoTurno(true);
    const ts = Date.now();
    const clienteAsignado = clienteSeleccionadoTemp;
    const fotoFinal = fotoPuntoTemp || null;

    setCliente(clienteAsignado);
    setTurnoInicioTs(ts);
    setFotoPunto(fotoFinal);
    setTurnoActivo(true);
    setSeleccionandoCliente(false);
    setPasoIniciarTurno("cliente");

    await guardarTurnoActivo(nombre, {
      cliente: clienteAsignado,
      inicio: ts,
      fotoPunto: fotoFinal,
      coords: coords || null,
      activo: true,
    });

    setIniciandoTurno(false);
  }

  async function finalizarTurno() {
    if (activos.length > 0) return;
    const finTs = Date.now();
    const duracionMin = turnoInicioTs ? Math.max(1, Math.round((finTs - turnoInicioTs) / 60000)) : 1;
    const clienteFinal = cliente;
    const fotoFinal = fotoPunto;

    setTurnoActivo(false);
    setCliente("");
    setTurnoInicioTs(null);
    setFotoPunto(null);

    await guardarTurnoActivo(nombre, null);

    if (turnoInicioTs) {
      await agregarTurno(nombre, {
        cliente: clienteFinal,
        inicio: turnoInicioTs,
        fin: finTs,
        duracionMin,
        fotoPunto: fotoFinal,
        fecha: new Date(finTs).toISOString(),
      });
    }

    setModalFinTurnoExitoso({
      duracionMin,
      cliente: clienteFinal,
      entregasTotal: historial.length,
    });

    setReloadTick((t) => t + 1);
  }

  async function manejarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const comprimida = await comprimirImagen(file, 480, 0.5);
      if (comprimida) {
        setFoto(comprimida);
      } else {
        alert("No se pudo procesar la foto de entrega. Intenta nuevamente.");
      }
    } catch {
      alert("Error en memoria al procesar la foto. Intenta cerrar apps.");
    }
  }

  async function manejarFotoDatafono(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const comprimida = await comprimirImagen(file, 480, 0.5);
      if (comprimida) {
        setFotoDatafono(comprimida);
      } else {
        alert("No se pudo procesar la foto del comprobante. Intenta nuevamente.");
      }
    } catch {
      alert("Error en memoria al procesar la foto. Intenta cerrar apps.");
    }
  }

  async function crearPedido() {
    if (!turnoActivo) {
      setErrorFotoPunto("Debes iniciar turno primero para poder despachar pedidos.");
      abrirSelectorCliente();
      return;
    }
    if (!destino.trim() || !metodoPago) return;
    if (cantidadPedidos < 1) return;

    // Validación obligatoria de comprobante si es Datáfono
    if (metodoPago === "datafono" && !fotoDatafono) {
      return;
    }

    const ts = Date.now();
    const nuevosRegistros: Pedido[] = [];
    
    for (let i = 0; i < cantidadPedidos; i++) {
      nuevosRegistros.push({
        id: idRef.current++,
        destino: destino.trim() + (cantidadPedidos > 1 ? ` (Pedido ${i + 1}/${cantidadPedidos})` : ""),
        nota: nota.trim(),
        cliente: cliente || "Directo",
        metodoPago,
        foto,
        fotoDatafono: metodoPago === "datafono" ? fotoDatafono : null,
        observacion: null,
        observacionTs: null,
        distanciaKm: estimacionRuta.distanciaKm,
        tiempoEstimadoMin: estimacionRuta.tiempoMin,
        novedades: [],
        estado: "saliendo",
        salidaTs: ts,
        entregaTs: null,
      });
    }

    const nuevosPedidos = [...nuevosRegistros, ...pedidos];
    setPedidos(nuevosPedidos);
    await guardarLista(`agilk-pedidos-locales:${nombre}`, nuevosPedidos);

    setDestino("");
    setNota("");
    setMetodoPago(null);
    setFoto(null);
    setFotoDatafono(null);
    setCantidadPedidos(1);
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
      const nuevosPedidos = pedidos.map((p) => {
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
      });
      
      setPedidos(nuevosPedidos);
      await guardarLista(`agilk-pedidos-locales:${nombre}`, nuevosPedidos);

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

    const nuevosPedidos = pedidos.map((p) =>
      p.id === id ? { ...p, estado: "entregado" as const, entregaTs: finTs } : p
    );
    
    setPedidos(nuevosPedidos);
    await guardarLista(`agilk-pedidos-locales:${nombre}`, nuevosPedidos);

    await agregarEntrega(nombre, {
      destino: pedido.destino,
      cliente: pedido.cliente || cliente || "Directo",
      metodoPago: pedido.metodoPago,
      duracionMin,
      distanciaKm: pedido.distanciaKm,
      tiempoEstimadoMin: pedido.tiempoEstimadoMin,
      foto: pedido.foto,
      fotoDatafono: pedido.fotoDatafono,
      nota: pedido.nota,
      novedades: pedido.novedades,
      fecha: new Date(finTs).toISOString(),
    });

    // Sincronización automática con el módulo de clientes/comercios
    const clienteNombre = pedido.cliente || cliente;
    if (clienteNombre) {
      try {
        const pedidosComercio = await leerPedidosComercio(clienteNombre);
        const match = pedidosComercio.find(
          (pc) =>
            pc.estado === "en_ruta" &&
            (pc.destino.toLowerCase().includes(pedido.destino.toLowerCase().slice(0, 14)) ||
              pedido.destino.toLowerCase().includes(pc.destino.toLowerCase().slice(0, 14)))
        );
        if (match) {
          await actualizarPedidoComercio(clienteNombre, match.id, {
            estado: "entregado",
            entregaTs: finTs,
            duracionMin,
            foto: pedido.foto,
            fotoDatafono: pedido.fotoDatafono,
          });
        }
      } catch (err) {
        console.warn("Aviso al sincronizar entrega con el comercio:", err);
      }
    }

    mostrarToast(`¡Entrega completada con éxito! (${duracionMin} min)`);
    setReloadTick((t) => t + 1);
  }

  function handleLogoutClick() {
    if (turnoActivo) {
      setModalConfirmarSalida(true);
    } else {
      onLogout();
    }
  }

  // Tracking de ubicación en turno activo con optimización para evitar parpadeos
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

    let ultimoEnvioTs = 0;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const ahora = Date.now();
        // Limitar llamadas para evitar re-renders excesivos
        if (ahora - ultimoEnvioTs < 3000) return;
        ultimoEnvioTs = ahora;

        const c: UbicacionCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          ts: ahora,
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

  return (
    <div style={shellStyle} id="mensajero-screen">
      <div style={phoneStyle} id="mensajero-card">
        {/* Cabecera */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Logo size={22} />
          <button
            id="mensajero-logout-btn"
            onClick={handleLogoutClick}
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
                  <Camera size={13} style={{ marginRight: 5 }} />
                  Inicio turno
                </button>
              )
            )}
          </div>

          {/* Miniatura de la fotografía del punto durante el turno activo */}
          {turnoActivo && fotoPunto && (
            <div
              id="turno-foto-punto-preview"
              onClick={() =>
                setFotoModal({
                  titulo: "Foto del Punto de Inicio de Turno",
                  url: fotoPunto,
                  detalle: `Cliente: ${cliente || "Punto de salida"}`,
                })
              }
              style={{
                marginTop: 12,
                background: "rgba(255, 255, 255, 0.1)",
                borderRadius: 10,
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                border: "1px solid rgba(255, 255, 255, 0.15)",
                cursor: "pointer",
              }}
              title="Toca para ampliar foto"
            >
              <img
                src={fotoPunto}
                alt="Foto del punto de inicio"
                style={{
                  width: 44,
                  height: 44,
                  objectFit: "cover",
                  borderRadius: 8,
                  border: "1px solid #fff",
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>
                  Foto del Punto Registrada
                </div>
                <div style={{ fontSize: 11, color: "#B7C7EA" }}>
                  Sede: {cliente || "Punto de salida"} · Toca para ver
                </div>
              </div>
              <span style={{ fontSize: 10.5, color: "#4ADE80", fontWeight: 700 }}>
                ✓ Verificada
              </span>
            </div>
          )}

          {!turnoActivo && seleccionandoCliente && (
            <div
              id="cliente-selector-box"
              style={{
                marginTop: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                background: "#F8FAFC",
                padding: 14,
                borderRadius: 12,
                border: `1px solid ${TOKENS.line}`,
              }}
            >
              {pasoIniciarTurno === "cliente" ? (
                <>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 700, color: TOKENS.ink }}>
                      Paso 1/2: Selecciona el Cliente
                    </div>
                    <span style={{ fontSize: 11, color: TOKENS.blue, fontWeight: 600 }}>Obligatorio</span>
                  </div>
                  <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 11.5, color: TOKENS.muted }}>
                    Elige el cliente o establecimiento donde iniciarás tu jornada de domicilios:
                  </div>
                  {Object.keys(clientesDisponibles).length === 0 ? (
                    <div style={{ ...emptyStyle, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E" }}>
                      No hay clientes registrados en la plataforma. Solicita al administrador registrar tus clientes para iniciar turno.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 200, overflowY: "auto" }}>
                      {Object.keys(clientesDisponibles).filter(k => clientesDisponibles[k]?.tarifaHora !== undefined).map((c) => (
                        <button
                          key={c}
                          id={`select-cliente-${c.replace(/\s+/g, "-").toLowerCase()}`}
                          onClick={() => seleccionarClienteParaTurno(c)}
                          style={{
                            ...listBtn,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "10px 14px",
                            background: "#fff",
                          }}
                        >
                          <span style={{ display: "flex", alignItems: "center" }}>
                            <Building2 size={14} style={{ marginRight: 8, color: TOKENS.blue }} />
                            <strong style={{ fontWeight: 600, fontSize: 13 }}>{c}</strong>
                          </span>
                          <span style={{ fontSize: 11.5, color: TOKENS.blue, fontWeight: 600 }}>Continuar →</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    id="cancelar-seleccion-cliente-btn"
                    onClick={() => setSeleccionandoCliente(false)}
                    style={{ ...dashedBtn, width: "100%", justifyContent: "center", marginTop: 4 }}
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  {/* Paso 2: Foto del punto */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 700, color: TOKENS.ink }}>
                      Paso 2/2: Fotografía del Punto
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        background: exigirFotoPunto ? "#DBEAFE" : "#F3F4F6",
                        color: exigirFotoPunto ? TOKENS.blue : TOKENS.muted,
                        padding: "2px 8px",
                        borderRadius: 12,
                        fontWeight: 700,
                      }}
                    >
                      {exigirFotoPunto ? "📷 Foto requerida" : "📷 Foto opcional"}
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: TOKENS.muted }}>
                    Cliente asignado: <strong style={{ color: TOKENS.ink }}>{clienteSeleccionadoTemp}</strong>
                  </div>

                  <div style={{ fontSize: 11.5, color: TOKENS.ink, background: "#EFF6FF", padding: 10, borderRadius: 8, border: "1px solid #BFDBFE" }}>
                    {exigirFotoPunto
                      ? "Por seguridad y control de turno, debes tomar una fotografía de la sede o punto de partida antes de iniciar."
                      : "Puedes adjuntar una foto del punto de partida para registro, o iniciar turno directamente."}
                  </div>

                  <input
                    ref={fotoPuntoInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    style={{ display: "none" }}
                    onChange={manejarFotoPunto}
                  />

                  {fotoPuntoTemp ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", background: "#fff", padding: 10, borderRadius: 10, border: `1px solid ${TOKENS.line}` }}>
                      <img
                        src={fotoPuntoTemp}
                        alt="Vista previa del punto"
                        style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 8 }}
                      />
                      <div style={{ display: "flex", gap: 8, width: "100%" }}>
                        <button
                          type="button"
                          onClick={() => fotoPuntoInputRef.current?.click()}
                          style={{ ...dashedBtn, flex: 1, justifyContent: "center", fontSize: 11.5 }}
                        >
                          <RotateCcw size={12} style={{ marginRight: 4 }} />
                          Repetir foto
                        </button>
                        <button
                          type="button"
                          onClick={() => setFotoPuntoTemp(null)}
                          style={{ ...dashedBtn, color: "#DC2626", borderColor: "#FCA5A5", fontSize: 11.5 }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      id="tomar-foto-punto-btn"
                      onClick={() => fotoPuntoInputRef.current?.click()}
                      style={{
                        ...dashedBtn,
                        width: "100%",
                        justifyContent: "center",
                        padding: "16px",
                        borderColor: exigirFotoPunto ? TOKENS.blue : TOKENS.line,
                        background: "#fff",
                      }}
                    >
                      <Camera size={18} style={{ marginRight: 8, color: TOKENS.blue }} />
                      <span style={{ fontWeight: 600, color: TOKENS.ink }}>
                        {exigirFotoPunto ? "Tomar foto de la sede / punto *" : "Tomar foto del punto (opcional)"}
                      </span>
                    </button>
                  )}

                  {errorFotoPunto && (
                    <div style={{ fontSize: 12, color: "#DC2626", fontWeight: 600, textAlign: "center" }}>
                      {errorFotoPunto}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setPasoIniciarTurno("cliente")}
                      style={{ ...dashedBtn, flex: 1, justifyContent: "center" }}
                    >
                      ← Cambiar cliente
                    </button>
                    <button
                      type="button"
                      id="confirmar-inicio-turno-btn"
                      onClick={confirmarInicioTurno}
                      disabled={iniciandoTurno || (exigirFotoPunto && !fotoPuntoTemp)}
                      style={{
                        ...primaryBtn,
                        flex: 1,
                        justifyContent: "center",
                        opacity: iniciandoTurno || (exigirFotoPunto && !fotoPuntoTemp) ? 0.6 : 1,
                      }}
                    >
                      {iniciandoTurno ? "Iniciando…" : "Comenzar Turno"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Mapa GPS en tiempo real estabilizado sin parpadeo */}
          {turnoActivo && (
            <div id="gps-map-preview" style={{ marginTop: 14 }}>
              <LiveGPSMap coords={coords} errorUbicacion={errorUbicacion} usuario={nombre} />
            </div>
          )}
        </div>

        {/* Banner de inicio de turno obligatorio cuando no hay turno activo */}
        {!turnoActivo && !seleccionandoCliente && (
          <div
            id="aviso-turno-obligatorio"
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 12,
              background: "#FEF2F2",
              border: "1.5px solid #FCA5A5",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldAlert size={18} color="#DC2626" />
              <div style={{ fontWeight: 700, fontSize: 13.5, color: "#991B1B" }}>
                Inicio de Turno Requerido
              </div>
            </div>
            <div style={{ fontSize: 12, color: "#7F1D1D", lineHeight: 1.4 }}>
              Para poder despachar y registrar pedidos, inicia tu turno con la sede asignada. Tu sesión se mantendrá abierta continuamente.
            </div>
            <button
              id="iniciar-turno-banner-btn"
              onClick={abrirSelectorCliente}
              style={{
                ...primaryBtn,
                background: "#DC2626",
                borderColor: "#B91C1C",
                justifyContent: "center",
                fontSize: 13,
                padding: "10px 14px",
              }}
            >
              <Camera size={15} style={{ marginRight: 6 }} />
              Iniciar Turno Ahora
            </button>
          </div>
        )}

        {/* Nuevo pedido botón (sólo habilitado con turno activo) */}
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

        {/* Formulario nuevo pedido con búsqueda en Maps y comprobante de datáfono */}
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

            {/* Foto opcional del paquete / pedido */}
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
                Tomar foto del pedido (opcional)
              </button>
            )}

            {/* Selector de Método de Pago */}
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

            {/* Subir Evidencia Obligatoria cuando el pago es Datáfono */}
            {metodoPago === "datafono" && (
              <div
                id="datafono-evidence-box"
                style={{
                  background: "#F0FDF4",
                  border: "1.5px solid #86EFAC",
                  borderRadius: 10,
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <CreditCard size={16} color="#16A34A" />
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: "#166534" }}>
                      Voucher de Datáfono (Obligatorio)
                    </span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: "#DC2626" }}>
                    * Requerido
                  </span>
                </div>

                <div style={{ fontSize: 11.5, color: "#15803D" }}>
                  Al cobrar con datáfono, debes tomar y subir la foto del voucher o comprobante de la transacción.
                </div>

                <input
                  id="datafono-voucher-file-input"
                  ref={fotoDatafonoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={manejarFotoDatafono}
                  style={{ display: "none" }}
                />

                {fotoDatafono ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", padding: 8, borderRadius: 8, border: "1px solid #BBF7D0" }}>
                    <img
                      src={fotoDatafono}
                      alt="Voucher datáfono"
                      style={{ width: 55, height: 55, objectFit: "cover", borderRadius: 6, border: "1px solid #86EFAC" }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#166534", display: "flex", alignItems: "center", gap: 4 }}>
                        <Check size={14} color="#16A34A" /> Voucher Adjunto
                      </div>
                      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                        <button
                          type="button"
                          id="retake-datafono-voucher-btn"
                          onClick={() => fotoDatafonoInputRef.current?.click()}
                          style={{ fontSize: 11, color: TOKENS.blue, fontWeight: 600, background: "none", border: "none", cursor: "pointer", padding: 0 }}
                        >
                          Repetir foto
                        </button>
                        <button
                          type="button"
                          id="remove-datafono-voucher-btn"
                          onClick={() => setFotoDatafono(null)}
                          style={{ fontSize: 11, color: "#DC2626", fontWeight: 600, background: "none", border: "none", cursor: "pointer", padding: 0 }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    id="take-datafono-voucher-btn"
                    onClick={() => fotoDatafonoInputRef.current?.click()}
                    style={{
                      ...dashedBtn,
                      background: "#fff",
                      borderColor: "#16A34A",
                      color: "#166534",
                      justifyContent: "center",
                      padding: "12px",
                    }}
                  >
                    <Camera size={16} style={{ marginRight: 6, color: "#16A34A" }} />
                    Tomar foto del voucher de datáfono *
                  </button>
                )}
              </div>
            )}

            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: TOKENS.ink, marginBottom: 4, display: "block" }}>
                Cantidad de pedidos (Mismo destino/ruta):
              </label>
              <input
                id="order-cantidad-input"
                type="number"
                min="1"
                value={cantidadPedidos}
                onChange={(e) => setCantidadPedidos(parseInt(e.target.value) || 1)}
                style={inputStyle}
              />
            </div>

            <button
              id="submit-order-saliendo-btn"
              onClick={crearPedido}
              disabled={!destino.trim() || !metodoPago || (metodoPago === "datafono" && !fotoDatafono)}
              style={{
                ...primaryBtnSm,
                marginTop: 4,
                opacity: !destino.trim() || !metodoPago || (metodoPago === "datafono" && !fotoDatafono) ? 0.5 : 1,
              }}
            >
              {metodoPago === "datafono" && !fotoDatafono
                ? "Adjunta el voucher de datáfono para continuar"
                : `Marcar saliendo (${estimacionRuta.distanciaKm} km)`}
            </button>
          </div>
        )}

        {/* Notificación Toast Temporal */}
        {toastExito && (
          <div
            id="mensajero-toast-exito"
            style={{
              background: TOKENS.green,
              color: "#fff",
              padding: "10px 14px",
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgba(22, 101, 52, 0.25)",
              animation: "fadeIn 0.2s ease",
            }}
          >
            <CheckCircle2 size={16} />
            <span>{toastExito}</span>
          </div>
        )}

        {/* Métricas en Vivo de la Jornada del Mensajero */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }} id="mensajero-metricas-grid">
          <div style={{ ...cardStyle, padding: "8px 6px", textAlign: "center" }}>
            <div style={{ fontSize: 10, color: TOKENS.muted, fontWeight: 600 }}>Total</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: TOKENS.blueDeep }}>{metricasJornada.totalPedidos}</div>
          </div>
          <div style={{ ...cardStyle, padding: "8px 6px", textAlign: "center", background: "#DBEAFE" }}>
            <div style={{ fontSize: 10, color: "#1E40AF", fontWeight: 600 }}>En Ruta</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#1D4ED8" }}>{metricasJornada.activosCount}</div>
          </div>
          <div style={{ ...cardStyle, padding: "8px 6px", textAlign: "center", background: "#DCFCE7" }}>
            <div style={{ fontSize: 10, color: "#15803D", fontWeight: 600 }}>Entregados</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#166534" }}>{metricasJornada.entregadosCount}</div>
          </div>
          <div style={{ ...cardStyle, padding: "8px 6px", textAlign: "center", background: "#FEF3C7" }}>
            <div style={{ fontSize: 10, color: "#B45309", fontWeight: 600 }}>Promedio</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#92400E" }}>
              {metricasJornada.tiempoPromedioMin > 0 ? `${metricasJornada.tiempoPromedioMin}m` : "-"}
            </div>
          </div>
        </div>

        {/* Herramientas Rápidas del Mensajero (Exportar, Liquidación PDF, WhatsApp) */}
        <div style={{ display: "flex", gap: 8 }} id="mensajero-toolbar">
          <button
            id="btn-mensajero-compartir-whatsapp"
            onClick={compartirResumenWhatsApp}
            title="Compartir resumen de entregas por WhatsApp"
            style={{
              ...primaryBtnSm,
              background: "#25D366",
              flex: 1.2,
              justifyContent: "center",
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11.5,
              padding: "8px 10px",
            }}
          >
            <Share2 size={14} />
            <span>Compartir WhatsApp</span>
          </button>

          <button
            id="btn-mensajero-exportar-pdf"
            onClick={exportarLiquidacionPDF}
            title="Descargar Liquidación Individual en PDF"
            style={{
              ...primaryBtnSm,
              background: "#fff",
              color: TOKENS.red,
              border: `1px solid ${TOKENS.line}`,
              flex: 1,
              justifyContent: "center",
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11.5,
              padding: "8px 8px",
            }}
          >
            <FileText size={14} />
            <span>Liquidación PDF</span>
          </button>

          <button
            id="btn-mensajero-exportar-csv"
            onClick={exportarTurnoCSV}
            title="Exportar registros a CSV"
            style={{
              ...iconBtn,
              background: "#fff",
              color: TOKENS.ink,
              border: `1px solid ${TOKENS.line}`,
              width: 36,
              height: 36,
              borderRadius: 8,
            }}
          >
            <Download size={15} />
          </button>
        </div>

        {/* Barra de Búsqueda y Filtros de Pedidos */}
        <div style={{ display: "flex", gap: 6 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              size={14}
              style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: TOKENS.muted }}
            />
            <input
              id="input-buscar-pedidos-mensajero"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar dirección, cliente, nota..."
              style={{ ...inputStyle, paddingLeft: 30, fontSize: 11.5, height: 34 }}
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: "none", background: "none", cursor: "pointer", color: TOKENS.muted }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            id="select-filtro-pago-mensajero"
            value={filtroPago}
            onChange={(e) => setFiltroPago(e.target.value)}
            style={{
              fontSize: 11,
              padding: "0 6px",
              borderRadius: 8,
              border: `1px solid ${TOKENS.line}`,
              background: "#fff",
              color: TOKENS.ink,
              fontWeight: 600,
              outline: "none",
            }}
          >
            <option value="todos">Todos pagos</option>
            <option value="efectivo">Efectivo</option>
            <option value="datafono">Datáfono</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </div>

        {/* Tabs: Activos e Historial */}
        <div style={tabsRow} id="mensajero-tabs">
          {[
            ["activos", `Activos (${activos.length})`],
            ["historial", `Entregados (${historial.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              id={`tab-${key}`}
              onClick={() => setVista(key as any)}
              style={{ ...tabBtn(vista === key), flex: 1 }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Listado de pedidos activos e historial filtrados */}
        <div
          id="pedidos-list-container"
          style={{
            marginTop: 8,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            paddingBottom: 8,
          }}
        >
          {pedidosFiltrados.length === 0 && (
            <div style={emptyStyle} id="empty-pedidos-message">
              {busqueda
                ? "No se encontraron entregas que coincidan con la búsqueda."
                : vista === "activos"
                ? turnoActivo
                  ? "Sin pedidos activos en ruta. Registra uno para empezar."
                  : "Inicia turno para registrar pedidos."
                : "Aún no hay entregas registradas en esta sesión."}
            </div>
          )}

          {pedidosFiltrados.map((p) => {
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
                        onClick={() =>
                          setFotoModal({
                            titulo: "Foto del Pedido",
                            url: p.foto!,
                            detalle: p.destino,
                          })
                        }
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 8,
                          objectFit: "cover",
                          marginTop: 2,
                          cursor: "pointer",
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

                {/* Comprobante de Datáfono si aplica */}
                {p.metodoPago === "datafono" && (
                  <div style={{ marginTop: 8 }}>
                    {p.fotoDatafono ? (
                      <button
                        type="button"
                        id={`btn-ver-voucher-${p.id}`}
                        onClick={() =>
                          setFotoModal({
                            titulo: "Comprobante / Voucher de Datáfono",
                            url: p.fotoDatafono!,
                            detalle: `Destino: ${p.destino}`,
                          })
                        }
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          background: "#F0FDF4",
                          border: "1px solid #86EFAC",
                          borderRadius: 6,
                          padding: "4px 8px",
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: "#166534",
                          cursor: "pointer",
                        }}
                      >
                        <CreditCard size={13} color="#16A34A" />
                        <span>Ver Voucher de Datáfono</span>
                        <Eye size={12} />
                      </button>
                    ) : (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#FEF2F2",
                          border: "1px solid #FCA5A5",
                          borderRadius: 6,
                          padding: "3px 7px",
                          fontSize: 11,
                          color: "#991B1B",
                          fontWeight: 600,
                        }}
                      >
                        <AlertTriangle size={11} color="#DC2626" />
                        Sin comprobante de datáfono
                      </span>
                    )}
                  </div>
                )}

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
                    <button
                      type="button"
                      id={`nav-whatsapp-btn-${p.id}`}
                      onClick={() => contactarClienteWhatsApp(p)}
                      title="Avisar al destinatario o cliente que vas en camino"
                      style={{
                        flex: 1,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                        padding: "6px 8px",
                        borderRadius: 6,
                        background: "#F0FDF4",
                        border: "1px solid #BBF7D0",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#166534",
                        cursor: "pointer",
                      }}
                    >
                      <Smartphone size={12} color="#16A34A" /> Avisar WA
                    </button>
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

        {/* ======================================================== */}
        {/* MODAL DE CONFIRMACIÓN AL CERRAR SESIÓN CON TURNO ACTIVO  */}
        {/* ======================================================== */}
        {modalConfirmarSalida && (
          <div
            id="modal-confirmar-salida-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              zIndex: 9999,
            }}
          >
            <div
              id="modal-confirmar-salida-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 20,
                width: "100%",
                maxWidth: 360,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ background: "#FEF2F2", color: "#DC2626", padding: 8, borderRadius: 10 }}>
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: TOKENS.ink }}>
                    Tienes un turno activo
                  </h3>
                  <span style={{ fontSize: 11.5, color: TOKENS.muted }}>
                    Sede: {cliente || "Punto de salida"}
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 12.5, color: TOKENS.ink, lineHeight: 1.4 }}>
                Para cerrar sesión de la aplicación, primero debes finalizar tu turno de manera obligatoria.
                {activos.length > 0 && " (Debes completar o reportar las entregas activas primero)."}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
                {activos.length === 0 && (
                  <button
                    type="button"
                    id="btn-confirm-finalizar-y-salir"
                    onClick={async () => {
                      await finalizarTurno();
                      setModalConfirmarSalida(false);
                      onLogout();
                    }}
                    style={{
                      ...primaryBtn,
                      background: "#DC2626",
                      borderColor: "#B91C1C",
                      justifyContent: "center",
                      padding: "10px",
                      fontSize: 12,
                    }}
                  >
                    Finalizar turno y cerrar sesión
                  </button>
                )}

                <button
                  type="button"
                  id="btn-cancelar-salida"
                  onClick={() => setModalConfirmarSalida(false)}
                  style={{
                    ...dashedBtn,
                    justifyContent: "center",
                    padding: "9px",
                    fontSize: 12,
                  }}
                >
                  Continuar en la aplicación
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL DE RESUMEN AL FINALIZAR TURNO                      */}
        {/* ======================================================== */}
        {modalFinTurnoExitoso && (
          <div
            id="modal-fin-turno-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              zIndex: 9999,
            }}
          >
            <div
              id="modal-fin-turno-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 20,
                width: "100%",
                maxWidth: 360,
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: "#DCFCE7",
                  color: "#16A34A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto",
                }}
              >
                <CheckCircle2 size={26} />
              </div>

              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: TOKENS.ink }}>
                ¡Turno Finalizado con Éxito!
              </h3>

              <div style={{ background: "#F8FAFC", padding: 12, borderRadius: 10, border: `1px solid ${TOKENS.line}`, fontSize: 12.5, color: TOKENS.ink }}>
                <div>Cliente: <strong>{modalFinTurnoExitoso.cliente || "Directo"}</strong></div>
                <div>Duración: <strong>{(modalFinTurnoExitoso.duracionMin / 60).toFixed(1)} horas</strong> ({modalFinTurnoExitoso.duracionMin} min)</div>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  id="btn-quedarse-en-app"
                  onClick={() => setModalFinTurnoExitoso(null)}
                  style={{ ...dashedBtn, flex: 1, justifyContent: "center", padding: "10px" }}
                >
                  Nuevo turno
                </button>
                <button
                  type="button"
                  id="btn-salir-despues-de-turno"
                  onClick={() => {
                    setModalFinTurnoExitoso(null);
                    onLogout();
                  }}
                  style={{ ...primaryBtn, flex: 1, justifyContent: "center", padding: "10px" }}
                >
                  Cerrar sesión
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL VISOR DE FOTOGRAFÍAS AMPLIADAS                    */}
        {/* ======================================================== */}
        {fotoModal && (
          <div
            id="modal-visor-foto-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              zIndex: 9999,
            }}
            onClick={() => setFotoModal(null)}
          >
            <div
              id="modal-visor-foto-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 16,
                maxWidth: 420,
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 13.5, color: TOKENS.ink }}>
                  {fotoModal.titulo}
                </strong>
                <X size={18} style={{ cursor: "pointer", color: TOKENS.muted }} onClick={() => setFotoModal(null)} />
              </div>

              {fotoModal.detalle && (
                <div style={{ fontSize: 11.5, color: TOKENS.muted }}>
                  {fotoModal.detalle}
                </div>
              )}

              <img
                src={fotoModal.url}
                alt={fotoModal.titulo}
                style={{
                  width: "100%",
                  maxHeight: 380,
                  objectFit: "contain",
                  borderRadius: 8,
                  border: `1px solid ${TOKENS.line}`,
                  background: "#000",
                }}
              />

              <button
                type="button"
                id="cerrar-visor-foto-btn"
                onClick={() => setFotoModal(null)}
                style={{ ...dashedBtn, width: "100%", justifyContent: "center", padding: "8px" }}
              >
                Cerrar imagen
              </button>
            </div>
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

        <CopyrightFooter />
      </div>
    </div>
  );
}
