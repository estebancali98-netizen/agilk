import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Plus,
  Share2,
  FileText,
  Download,
  Search,
  X,
  Sparkles,
  CheckCircle2,
  Wrench,
  Clock3,
  PhoneOff,
  Building,
  CloudRain,
  MapPin,
  MessageSquare,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Pedido, UbicacionCoords, TipoNovedad, PedidoCliente } from "../types";
import { CopyrightFooter } from "./Common";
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
  aceptarPedidoComercio,
  rechazarPedidoComercio,
} from "../services/storage";
import { comprimirImagen } from "../utils/imageCompressor";
import { calcularEstimacionEntrega, EstimacionRuta } from "../utils/geoUtils";

import { MensajeroHeader } from "./mensajero/MensajeroHeader";
import { TurnoHeroCard } from "./mensajero/TurnoHeroCard";
import { SolicitudesComercioList } from "./mensajero/SolicitudesComercioList";
import { MetricasBar } from "./mensajero/MetricasBar";
import { RegistrarPedidoModal } from "./mensajero/RegistrarPedidoModal";
import { PedidoCard } from "./mensajero/PedidoCard";
import {
  FotoModalViewer,
  NovedadModalDialog,
  ConfirmarSalidaModal,
  FinTurnoExitosoModal,
  VoucherDatafonoModal,
} from "./mensajero/MensajeroModals";

interface MensajeroViewProps {
  nombre: string;
  onLogout: () => void;
}

// Opciones predefinidas de novedades e incidencias
const OPCIONES_NOVEDADES: {
  tipo: TipoNovedad;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  bg: string;
}[] = [
  { tipo: "varado", label: "Varado / Avería mecánica", icon: Wrench, color: "#EF4444", bg: "#450A0A" },
  { tipo: "esperando_cliente", label: "Esperando al cliente", icon: Clock3, color: "#F59E0B", bg: "#451A03" },
  { tipo: "cliente_no_responde", label: "Cliente no responde", icon: PhoneOff, color: "#F97316", bg: "#431407" },
  { tipo: "dejado_en_porteria", label: "Dejado en portería", icon: Building, color: "#3B82F6", bg: "#172554" },
  { tipo: "lluvia_fuerte", label: "Lluvia fuerte / Clima", icon: CloudRain, color: "#14B8A6", bg: "#042F2E" },
  { tipo: "direccion_incorrecta", label: "Dirección incorrecta", icon: MapPin, color: "#A855F7", bg: "#3B0764" },
  { tipo: "otro", label: "Otra novedad", icon: MessageSquare, color: "#94A3B8", bg: "#1E293B" },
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

  const [clientesDisponibles, setClientesDisponibles] = useState<Record<string, { tarifaHora: number; direccion?: string }>>({});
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
  const [pedidosSolicitadosComercio, setPedidosSolicitadosComercio] = useState<PedidoCliente[]>([]);
  const [procesandoPedidoId, setProcesandoPedidoId] = useState<string | null>(null);

  // Voucher de datáfono al finalizar entrega
  const [pedidoParaVoucher, setPedidoParaVoucher] = useState<Pedido | null>(null);
  const [fotoVoucherTemp, setFotoVoucherTemp] = useState<string | null>(null);
  const [guardandoVoucher, setGuardandoVoucher] = useState(false);
  const [errorVoucher, setErrorVoucher] = useState("");
  const fotoVoucherInputRef = useRef<HTMLInputElement | null>(null);

  // Modal para ver fotos ampliadas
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

  // Modal de registro de novedades
  const [novedadModalActiva, setNovedadModalActiva] = useState<{
    pedidoId: number;
    opcion: typeof OPCIONES_NOVEDADES[0];
  } | null>(null);
  const [notaNovedad, setNotaNovedad] = useState("");
  const [guardandoNovedad, setGuardandoNovedad] = useState(false);

  // Búsqueda dinámica y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroPago, setFiltroPago] = useState<string>("todos");
  const [toastExito, setToastExito] = useState<string | null>(null);

  function mostrarToast(msg: string) {
    setToastExito(msg);
    setTimeout(() => setToastExito(null), 3500);
  }

  function copiarTextoAlPortapapeles(texto: string) {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(texto);
      mostrarToast(`¡Copiado: ${texto.slice(0, 24)}...!`);
    }
  }

  const [reloadTick, setReloadTick] = useState(0);

  const idRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fotoPuntoInputRef = useRef<HTMLInputElement | null>(null);
  const fotoDatafonoInputRef = useRef<HTMLInputElement | null>(null);

  // Pedidos del turno actual o más reciente
  const pedidosTurno = useMemo(() => {
    if (turnoActivo && turnoInicioTs) {
      return pedidos.filter((p) => (p.salidaTs || 0) >= turnoInicioTs - 120000);
    }
    if (turnoActivo) {
      return pedidos;
    }
    return pedidos;
  }, [pedidos, turnoActivo, turnoInicioTs]);

  const activos = useMemo(() => pedidosTurno.filter((p) => p.estado === "saliendo"), [pedidosTurno]);
  const historial = useMemo(() => pedidosTurno.filter((p) => p.estado === "entregado"), [pedidosTurno]);

  const pedidosPendientesAceptacion = useMemo(() => {
    return pedidosSolicitadosComercio.filter((p) => {
      const esPendiente = p.estado === "pendiente" || p.estado === "solicitado";
      if (esPendiente) {
        if (!p.rechazadoPor || !p.rechazadoPor.includes(nombre)) {
          if (!p.mensajeroAsignado || p.mensajeroAsignado === nombre) {
            return true;
          }
        }
      }
      return false;
    });
  }, [pedidosSolicitadosComercio, nombre]);

  const estimacionRuta = useMemo<EstimacionRuta>(() => {
    return calcularEstimacionEntrega(destino, cliente);
  }, [destino, cliente]);

  const metricasJornada = useMemo(() => {
    const totalPedidos = pedidosTurno.length;
    const activosCount = activos.length;
    const entregadosCount = historial.length;
    let tiempoTotalMin = 0;
    let entregadosConTiempo = 0;
    let efectivoCount = 0;
    let datafonoCount = 0;
    let transferenciaCount = 0;
    let conNovedadCount = 0;

    pedidosTurno.forEach((p) => {
      if (p.metodoPago === "efectivo") efectivoCount++;
      else if (p.metodoPago === "datafono") datafonoCount++;
      else if (p.metodoPago === "transferencia") transferenciaCount++;

      if (p.novedades && p.novedades.length > 0) conNovedadCount++;

      if (p.estado === "entregado" && p.salidaTs && p.entregaTs) {
        const dur = Math.max(1, Math.round((p.entregaTs - p.salidaTs) / 60000));
        tiempoTotalMin += dur;
        entregadosConTiempo++;
      }
    });

    const tiempoPromedioMin = entregadosConTiempo > 0 ? Math.round(tiempoTotalMin / entregadosConTiempo) : 0;

    return {
      totalPedidos,
      activosCount,
      entregadosCount,
      tiempoPromedioMin,
      efectivoCount,
      datafonoCount,
      transferenciaCount,
      conNovedadCount,
    };
  }, [pedidosTurno, activos, historial]);

  const pedidosFiltrados = useMemo(() => {
    const base = vista === "activos" ? activos : historial;
    return base.filter((p) => {
      if (filtroPago !== "todos" && p.metodoPago !== filtroPago) return false;
      if (!busqueda.trim()) return true;
      const b = busqueda.toLowerCase().trim();
      const matchDestino = p.destino.toLowerCase().includes(b);
      const matchCliente = p.cliente?.toLowerCase().includes(b);
      const matchNota = p.nota?.toLowerCase().includes(b);
      const matchObservacion = p.observacion?.toLowerCase().includes(b);
      return matchDestino || matchCliente || matchNota || matchObservacion;
    });
  }, [vista, activos, historial, filtroPago, busqueda]);

  // Exportar a CSV
  function exportarTurnoCSV() {
    if (pedidosTurno.length === 0) {
      alert("No hay entregas registradas en este turno para exportar.");
      return;
    }
    const headers = ["ID", "Fecha_Salida", "Fecha_Entrega", "Cliente_Sede", "Destino", "Metodo_Pago", "Estado", "Duracion_Min", "Distancia_Km", "Nota", "Novedades"];
    const rows = pedidosTurno.map((p) => [
      p.id,
      p.salidaTs ? new Date(p.salidaTs).toLocaleString("es-CO") : "",
      p.entregaTs ? new Date(p.entregaTs).toLocaleString("es-CO") : "",
      `"${p.cliente || "Directo"}"`,
      `"${p.destino.replace(/"/g, '""')}"`,
      p.metodoPago,
      p.estado,
      p.entregaTs && p.salidaTs ? Math.max(1, Math.round((p.entregaTs - p.salidaTs) / 60000)) : "",
      p.distanciaKm || "",
      `"${(p.nota || "").replace(/"/g, '""')}"`,
      `"${(p.novedades || []).map((n) => n.label).join(" | ")}"`,
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Entregas_${nombre}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    mostrarToast("Historial exportado a CSV");
  }

  // Generar Liquidación PDF
  function exportarLiquidacionPDF() {
    if (historial.length === 0 && !turnoInicioTs) {
      alert("No hay actividad suficiente registrada en este turno para generar la liquidación.");
      return;
    }

    const doc = new jsPDF();
    const ahora = new Date();
    const duracionTurnoHoras = turnoInicioTs ? ((ahora.getTime() - turnoInicioTs) / 3600000).toFixed(2) : "0";

    doc.setFillColor(18, 62, 143);
    doc.rect(0, 0, 210, 24, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("ÁGIL-K · COMPROBANTE DE LIQUIDACIÓN DE TURNO", 14, 15);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${ahora.toLocaleDateString("es-CO")} ${ahora.toLocaleTimeString("es-CO")}`, 140, 15);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Datos del Mensajero y Jornada:", 14, 34);

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.text(`Mensajero: ${nombre}`, 14, 41);
    doc.text(`Cliente / Sede Asignada: ${cliente || "Directo"}`, 14, 47);
    doc.text(`Inicio de Turno: ${turnoInicioTs ? new Date(turnoInicioTs).toLocaleTimeString("es-CO") : "N/A"}`, 14, 53);
    doc.text(`Total Entregas Realizadas: ${historial.length} pedidos`, 120, 41);
    doc.text(`Horas Laboradas: ~${duracionTurnoHoras} hrs`, 120, 47);
    doc.text(`Promedio por Entrega: ${metricasJornada.tiempoPromedioMin} min`, 120, 53);

    doc.setDrawColor(226, 232, 240);
    doc.line(14, 58, 196, 58);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("Desglose de Formas de Pago:", 14, 66);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`• Pagos en Efectivo: ${metricasJornada.efectivoCount} pedidos`, 16, 73);
    doc.text(`• Pagos con Datáfono (Voucher): ${metricasJornada.datafonoCount} pedidos`, 16, 79);
    doc.text(`• Pagos por Transferencia: ${metricasJornada.transferenciaCount} pedidos`, 16, 85);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("Detalle de Pedidos Entregados:", 14, 96);

    let currentY = 104;
    doc.setFillColor(241, 245, 249);
    doc.rect(14, currentY - 5, 182, 7, "F");
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "bold");
    doc.text("#", 16, currentY);
    doc.text("Destino", 26, currentY);
    doc.text("Pago", 110, currentY);
    doc.text("Salida", 135, currentY);
    doc.text("Entrega", 155, currentY);
    doc.text("Duración", 175, currentY);

    currentY += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    historial.forEach((p, index) => {
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;
      }
      const dur = p.entregaTs && p.salidaTs ? `${Math.max(1, Math.round((p.entregaTs - p.salidaTs) / 60000))} min` : "-";
      const salidaHora = p.salidaTs ? new Date(p.salidaTs).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : "-";
      const entregaHora = p.entregaTs ? new Date(p.entregaTs).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : "-";

      doc.text(String(index + 1), 16, currentY);
      doc.text(doc.splitTextToSize(p.destino, 80), 26, currentY);
      doc.text(p.metodoPago, 110, currentY);
      doc.text(salidaHora, 135, currentY);
      doc.text(entregaHora, 155, currentY);
      doc.text(dur, 175, currentY);

      currentY += 7;
    });

    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("Ágil-K Logística · © Juan Esteban Rodríguez Ariza · Cali, Colombia", 14, 290);

    doc.save(`Liquidacion_${nombre}_${new Date().toISOString().slice(0, 10)}.pdf`);
    mostrarToast("Liquidación en PDF generada exitosamente");
  }

  // Compartir resumen por WhatsApp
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

  // Avisar al destinatario por WhatsApp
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

  // Sincronizaciones Firebase
  useEffect(() => {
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

    const unsubClientes = suscribirObjetoAppData<Record<string, { tarifaHora: number; direccion?: string }>>(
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

  useEffect(() => {
    if (!cliente || !turnoActivo) {
      setPedidosSolicitadosComercio([]);
      return;
    }

    const cargarPedidos = async () => {
      try {
        const lista = await leerPedidosComercio(cliente);
        if (lista && Array.isArray(lista)) {
          setPedidosSolicitadosComercio(lista);
        }
      } catch (err) {
        console.warn("Aviso cargando pedidos de comercio:", err);
      }
    };

    cargarPedidos();

    const unsubComercio = suscribirListaAppData<PedidoCliente>(
      `agilk-pedidos-comercio:${cliente}`,
      (listaRemota) => {
        if (listaRemota && Array.isArray(listaRemota)) {
          setPedidosSolicitadosComercio(listaRemota);
        }
      }
    );

    const interval = setInterval(cargarPedidos, 5000);

    return () => {
      unsubComercio();
      clearInterval(interval);
    };
  }, [cliente, turnoActivo]);

  async function handleAceptarPedidoComercio(p: PedidoCliente) {
    if (procesandoPedidoId) return;
    setProcesandoPedidoId(p.id);
    try {
      const res = await aceptarPedidoComercio(p.cliente, p.id, nombre);
      if (res.success) {
        mostrarToast(`¡Pedido aceptado! Destino: ${p.destino}`);
      } else {
        alert(res.error || "No fue posible aceptar este pedido.");
      }
    } catch (e) {
      console.error(e);
      alert("Error al procesar la aceptación del pedido.");
    } finally {
      setProcesandoPedidoId(null);
    }
  }

  async function handleRechazarPedidoComercio(p: PedidoCliente) {
    if (procesandoPedidoId) return;
    setProcesandoPedidoId(p.id);
    try {
      const res = await rechazarPedidoComercio(p.cliente, p.id, nombre);
      if (res.success) {
        mostrarToast("Has declinado el pedido.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProcesandoPedidoId(null);
    }
  }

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
        setErrorFotoPunto("Error al procesar la foto.");
      }
    } catch {
      setErrorFotoPunto("Error en memoria al comprimir la foto.");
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

    setPedidos([]);
    idRef.current = 1;
    await guardarLista(`agilk-pedidos-locales:${nombre}`, []);

    await guardarTurnoActivo(nombre, {
      cliente: clienteAsignado,
      inicio: ts,
      fotoPunto: fotoFinal,
      coords: coords || null,
      activo: true,
    });

    setIniciandoTurno(false);
    mostrarToast(`¡Turno iniciado con éxito en ${clienteAsignado}!`);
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
        alert("No se pudo procesar la foto.");
      }
    } catch {
      alert("Error al procesar la foto.");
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
        alert("No se pudo procesar la foto del comprobante.");
      }
    } catch {
      alert("Error al procesar el voucher.");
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
        fotoDatafono: null,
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
    mostrarToast("¡Pedido despachado en ruta!");
  }

  async function confirmarRegistroNovedad() {
    if (!novedadModalActiva) return;
    setGuardandoNovedad(true);

    try {
      const { pedidoId, opcion } = novedadModalActiva;
      const pedido = pedidos.find((p) => p.id === pedidoId);
      const nuevaNov = await registrarNovedad({
        usuario: nombre,
        tipo: opcion.tipo,
        label: opcion.label,
        nota: notaNovedad.trim() || undefined,
        timestamp: Date.now(),
        cliente: pedido?.cliente || cliente,
        destino: pedido?.destino,
      });

      const nuevosPedidos = pedidos.map((p) => {
        if (p.id === pedidoId) {
          const novedadesActuales = p.novedades || [];
          return {
            ...p,
            observacion: opcion.label,
            observacionTs: Date.now(),
            novedades: [nuevaNov, ...novedadesActuales],
          };
        }
        return p;
      });

      setPedidos(nuevosPedidos);
      await guardarLista(`agilk-pedidos-locales:${nombre}`, nuevosPedidos);

      setNovedadModalActiva(null);
      setNotaNovedad("");
      mostrarToast("Novedad registrada exitosamente");
    } catch (err) {
      console.error("Error al registrar novedad:", err);
    } finally {
      setGuardandoNovedad(false);
    }
  }

  async function manejarFotoVoucher(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const comprimida = await comprimirImagen(file, 480, 0.5);
      if (comprimida) {
        setFotoVoucherTemp(comprimida);
        setErrorVoucher("");
      } else {
        setErrorVoucher("No se pudo procesar la foto.");
      }
    } catch {
      setErrorVoucher("Error en memoria al comprimir la imagen.");
    }
  }

  async function marcarEntregado(id: number) {
    const pedido = pedidos.find((p) => p.id === id);
    if (!pedido) return;

    // Si es datáfono y no tiene aún la foto del comprobante/voucher, solicitarla ahora mismo
    if (pedido.metodoPago === "datafono" && !pedido.fotoDatafono) {
      setPedidoParaVoucher(pedido);
      setFotoVoucherTemp(null);
      setErrorVoucher("");
      return;
    }

    await procesarFinalizacionEntrega(pedido, pedido.fotoDatafono || null);
  }

  async function procesarFinalizacionEntrega(pedido: Pedido, voucherFinal: string | null) {
    const finTs = Date.now();
    const duracionMin = Math.max(1, Math.round((finTs - pedido.salidaTs) / 60000));

    const nuevosPedidos = pedidos.map((p) =>
      p.id === pedido.id
        ? {
            ...p,
            estado: "entregado" as const,
            entregaTs: finTs,
            fotoDatafono: voucherFinal,
          }
        : p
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
      fotoDatafono: voucherFinal,
      nota: pedido.nota,
      novedades: pedido.novedades,
      fecha: new Date(finTs).toISOString(),
    });

    const clienteNombre = pedido.cliente || cliente;
    if (clienteNombre) {
      try {
        if (pedido.idPedidoCliente) {
          await actualizarPedidoComercio(clienteNombre, pedido.idPedidoCliente, {
            estado: "entregado",
            entregaTs: finTs,
            duracionMin,
            foto: pedido.foto,
            fotoDatafono: voucherFinal,
          });
        } else {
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
              fotoDatafono: voucherFinal,
            });
          }
        }
      } catch (err) {
        console.warn("Aviso al sincronizar con comercio:", err);
      }
    }

    mostrarToast(`¡Entrega completada con éxito! (${duracionMin} min)`);
    setReloadTick((t) => t + 1);
  }

  async function confirmarEntregaConVoucher() {
    if (!pedidoParaVoucher) return;
    if (!fotoVoucherTemp) {
      setErrorVoucher("Debes tomar o adjuntar la foto del voucher para finalizar la entrega.");
      return;
    }
    setGuardandoVoucher(true);
    try {
      await procesarFinalizacionEntrega(pedidoParaVoucher, fotoVoucherTemp);
      setPedidoParaVoucher(null);
      setFotoVoucherTemp(null);
      setErrorVoucher("");
    } catch (err) {
      console.error("Error al finalizar con voucher:", err);
      setErrorVoucher("Ocurrió un error al guardar el voucher.");
    } finally {
      setGuardandoVoucher(false);
    }
  }

  function handleLogoutClick() {
    if (turnoActivo) {
      setModalConfirmarSalida(true);
    } else {
      onLogout();
    }
  }

  // Tracking GPS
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
          setErrorUbicacion("Permiso de GPS no concedido.");
        } else {
          setErrorUbicacion("Buscando señal GPS...");
        }
      },
      { enableHighAccuracy: true, maximumAge: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [turnoActivo, nombre]);

  return (
    <div
      id="mensajero-screen"
      className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-start pb-24 selection:bg-blue-600 selection:text-white"
    >
      {/* Toast Notification */}
      {toastExito && (
        <div
          id="mensajero-toast-exito"
          className="fixed top-4 z-50 bg-emerald-600 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-2xl shadow-xl shadow-emerald-950/50 flex items-center gap-2 animate-bounce"
        >
          <CheckCircle2 size={16} />
          <span>{toastExito}</span>
        </div>
      )}

      {/* Main Container Frame */}
      <div
        id="mensajero-card"
        className="w-full max-w-lg mx-auto bg-slate-900 sm:rounded-3xl sm:border sm:border-slate-800 sm:shadow-2xl flex flex-col p-3.5 sm:p-5 gap-3.5 sm:gap-4 relative"
      >
        {/* Top Mobile Bar */}
        <MensajeroHeader
          nombre={nombre}
          turnoActivo={turnoActivo}
          cliente={cliente}
          onLogoutClick={handleLogoutClick}
        />

        {/* Hero Shift Card & Start Flow */}
        <TurnoHeroCard
          turnoActivo={turnoActivo}
          cliente={cliente}
          turnoInicioTs={turnoInicioTs}
          fotoPunto={fotoPunto}
          coords={coords}
          errorUbicacion={errorUbicacion}
          nombre={nombre}
          activosCount={activos.length}
          seleccionandoCliente={seleccionandoCliente}
          pasoIniciarTurno={pasoIniciarTurno}
          clientesDisponibles={clientesDisponibles}
          clienteSeleccionadoTemp={clienteSeleccionadoTemp}
          fotoPuntoTemp={fotoPuntoTemp}
          errorFotoPunto={errorFotoPunto}
          iniciandoTurno={iniciandoTurno}
          exigirFotoPunto={exigirFotoPunto}
          fotoPuntoInputRef={fotoPuntoInputRef}
          onAbrirSelectorCliente={abrirSelectorCliente}
          onCancelarSeleccionCliente={() => setSeleccionandoCliente(false)}
          onSeleccionarClienteParaTurno={seleccionarClienteParaTurno}
          onPasoCliente={() => setPasoIniciarTurno("cliente")}
          onManejarFotoPunto={manejarFotoPunto}
          onEliminarFotoPuntoTemp={() => setFotoPuntoTemp(null)}
          onConfirmarInicioTurno={confirmarInicioTurno}
          onFinalizarTurno={finalizarTurno}
          onVerFotoModal={setFotoModal}
        />

        {/* Incoming Order Requests from Commerce */}
        {turnoActivo && (
          <SolicitudesComercioList
            pedidos={pedidosPendientesAceptacion}
            clienteNombre={cliente}
            procesandoPedidoId={procesandoPedidoId}
            onAceptar={handleAceptarPedidoComercio}
            onRechazar={handleRechazarPedidoComercio}
            onCopiarTexto={copiarTextoAlPortapapeles}
          />
        )}

        {/* Metrics Bento Grid */}
        <MetricasBar
          totalPedidos={metricasJornada.totalPedidos}
          activosCount={metricasJornada.activosCount}
          entregadosCount={metricasJornada.entregadosCount}
          tiempoPromedioMin={metricasJornada.tiempoPromedioMin}
        />

        {/* Main Dispatch Action Button */}
        {turnoActivo && (
          <button
            id="open-register-order-btn"
            type="button"
            onClick={() => setFormAbierto(true)}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Plus size={18} />
            <span>Despachar / Registrar Pedido Manual</span>
          </button>
        )}

        {/* Quick Tools: WhatsApp, PDF, CSV */}
        <div id="mensajero-toolbar" className="flex items-center gap-2">
          <button
            id="btn-mensajero-compartir-whatsapp"
            type="button"
            onClick={compartirResumenWhatsApp}
            className="flex-1 py-2.5 px-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            title="Compartir resumen por WhatsApp"
          >
            <Share2 size={13} />
            <span className="truncate">Resumen WA</span>
          </button>

          <button
            id="btn-mensajero-exportar-pdf"
            type="button"
            onClick={exportarLiquidacionPDF}
            className="flex-1 py-2.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            title="Descargar Liquidación en PDF"
          >
            <FileText size={13} className="text-rose-400" />
            <span className="truncate">Liquidación PDF</span>
          </button>

          <button
            id="btn-mensajero-exportar-csv"
            type="button"
            onClick={exportarTurnoCSV}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center active:scale-95 transition-all"
            title="Exportar CSV"
          >
            <Download size={14} />
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              id="input-buscar-pedidos-mensajero"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar destino, cliente, nota..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-7 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <select
            id="select-filtro-pago-mensajero"
            value={filtroPago}
            onChange={(e) => setFiltroPago(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-200 font-bold focus:outline-none focus:border-blue-500"
          >
            <option value="todos">Todos pagos</option>
            <option value="efectivo">Efectivo</option>
            <option value="datafono">Datáfono</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </div>

        {/* Segmented View Tabs */}
        <div
          id="mensajero-tabs"
          className="grid grid-cols-2 p-1 rounded-2xl bg-slate-950 border border-slate-800 gap-1"
        >
          <button
            id="tab-activos"
            type="button"
            onClick={() => setVista("activos")}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              vista === "activos"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <span>En Ruta</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                vista === "activos" ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
              }`}
            >
              {activos.length}
            </span>
          </button>

          <button
            id="tab-historial"
            type="button"
            onClick={() => setVista("historial")}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              vista === "historial"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <span>Entregados</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                vista === "historial" ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
              }`}
            >
              {historial.length}
            </span>
          </button>
        </div>

        {/* Delivery Orders List */}
        <div id="pedidos-list-container" className="flex flex-col gap-2.5">
          {pedidosFiltrados.length === 0 ? (
            <div
              id="empty-pedidos-message"
              className="p-8 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center flex flex-col items-center justify-center gap-2"
            >
              <div className="w-10 h-10 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center">
                <Search size={18} />
              </div>
              <p className="text-xs text-slate-400 max-w-xs">
                {busqueda
                  ? "No se encontraron entregas que coincidan con la búsqueda."
                  : vista === "activos"
                  ? turnoActivo
                    ? "Sin pedidos en ruta actualmente. ¡Buen momento para despachar!"
                    : "Abre tu turno para comenzar a registrar entregas."
                  : "Aún no hay entregas finalizadas en esta jornada."}
              </p>
            </div>
          ) : (
            pedidosFiltrados.map((p, idx) => (
              <PedidoCard
                key={p.id}
                pedido={p}
                indice={idx}
                opcionesNovedades={OPCIONES_NOVEDADES}
                onMarcarEntregado={marcarEntregado}
                onAbrirNovedad={(pedidoId, opc) =>
                  setNovedadModalActiva({ pedidoId, opcion: opc })
                }
                onVerFotoModal={setFotoModal}
                onContactarWhatsApp={contactarClienteWhatsApp}
                onCopiarTexto={copiarTextoAlPortapapeles}
              />
            ))
          )}
        </div>

        {/* Modal: Dispatch Form */}
        <RegistrarPedidoModal
          abierto={formAbierto}
          destino={destino}
          setDestino={setDestino}
          nota={nota}
          setNota={setNota}
          metodoPago={metodoPago}
          setMetodoPago={setMetodoPago}
          foto={foto}
          setFoto={setFoto}
          fotoDatafono={fotoDatafono}
          setFotoDatafono={setFotoDatafono}
          cantidadPedidos={cantidadPedidos}
          setCantidadPedidos={setCantidadPedidos}
          estimacionRuta={estimacionRuta}
          fileInputRef={fileInputRef}
          fotoDatafonoInputRef={fotoDatafonoInputRef}
          onManejarFoto={manejarFoto}
          onManejarFotoDatafono={manejarFotoDatafono}
          onCrearPedido={crearPedido}
          onCerrar={() => setFormAbierto(false)}
        />

        {/* Voucher Datáfono al Finalizar Entrega */}
        <VoucherDatafonoModal
          abierto={!!pedidoParaVoucher}
          pedido={pedidoParaVoucher}
          fotoVoucher={fotoVoucherTemp}
          error={errorVoucher}
          guardando={guardandoVoucher}
          onTomarFoto={manejarFotoVoucher}
          onEliminarFoto={() => setFotoVoucherTemp(null)}
          onConfirmar={confirmarEntregaConVoucher}
          onCerrar={() => {
            setPedidoParaVoucher(null);
            setFotoVoucherTemp(null);
            setErrorVoucher("");
          }}
        />

        {/* Modals: Photo Viewer, Novedades, Shift Confirmation */}
        <FotoModalViewer
          fotoModal={fotoModal}
          onCerrar={() => setFotoModal(null)}
        />

        <NovedadModalDialog
          novedadActiva={novedadModalActiva}
          notaNovedad={notaNovedad}
          setNotaNovedad={setNotaNovedad}
          guardandoNovedad={guardandoNovedad}
          onConfirmar={confirmarRegistroNovedad}
          onCerrar={() => {
            setNovedadModalActiva(null);
            setNotaNovedad("");
          }}
        />

        <ConfirmarSalidaModal
          activo={modalConfirmarSalida}
          cliente={cliente}
          activosCount={activos.length}
          onFinalizarYSalir={async () => {
            await finalizarTurno();
            setModalConfirmarSalida(false);
            onLogout();
          }}
          onCancelar={() => setModalConfirmarSalida(false)}
        />

        <FinTurnoExitosoModal
          modalFinTurno={modalFinTurnoExitoso}
          onNuevoTurno={() => setModalFinTurnoExitoso(null)}
          onCerrarSesion={() => {
            setModalFinTurnoExitoso(null);
            onLogout();
          }}
        />

        <CopyrightFooter />
      </div>
    </div>
  );
}
