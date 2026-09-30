import React, { useState, useEffect, useMemo } from "react";
import {
  Store,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Phone,
  MessageSquare,
  MapPin,
  ExternalLink,
  Search,
  FileText,
  DollarSign,
  UserCheck,
  Send,
  X,
  Share2,
  Download,
  RotateCcw,
  Bike,
  ShieldCheck,
  Camera,
  ChevronRight,
  LogOut,
  Sparkles,
  CreditCard,
  Banknote,
  Smartphone,
  Navigation,
} from "lucide-react";
import { PedidoCliente, TurnoActivoState, Cliente, UserProfile, TurnoRegistro, UbicacionCoords } from "../types";
import {
  TOKENS,
  Logo,
  primaryBtn,
  primaryBtnSm,
  iconBtn,
  cardStyle,
  inputStyle,
  shellStyle,
  phoneStyle,
  tabBtn,
  tabsRow,
  CopyrightFooter,
} from "./Common";
import {
  leerClientes,
  leerPedidosComercio,
  guardarPedidosComercio,
  crearPedidoComercio,
  actualizarPedidoComercio,
  eliminarPedidoComercio,
  suscribirListaAppData,
  suscribirTurnosActivosTodos,
  suscribirUbicacion,
  leerPerfil,
  leerMensajerosDeComercio,
} from "../services/storage";
import { LiveGPSMap } from "./LiveGPSMap";
import { jsPDF } from "jspdf";

interface ClienteViewProps {
  clienteNombre: string;
  onLogout: () => void;
}

export function ClienteView({ clienteNombre, onLogout }: ClienteViewProps) {
  const [clienteActual, setClienteActual] = useState(clienteNombre);
  const [todosClientes, setTodosClientes] = useState<Record<string, Cliente>>({});
  const [pedidos, setPedidos] = useState<PedidoCliente[]>([]);
  const [cargando, setCargando] = useState(true);

  // Turnos activos de mensajeros y lista completa de mensajeros de la sede
  const [turnosActivos, setTurnosActivos] = useState<{ usuario: string; turno: TurnoActivoState }[]>([]);
  const [perfilesMensajeros, setPerfilesMensajeros] = useState<Record<string, UserProfile>>({});
  const [mensajerosComercio, setMensajerosComercio] = useState<
    {
      usuario: string;
      nombres?: string;
      apellidos?: string;
      telefono?: string;
      enTurnoActivo: boolean;
      turnoActivo?: TurnoActivoState | null;
      turnosHoy: TurnoRegistro[];
      fotoPunto?: string | null;
      pedidosAsignadosHoyCount: number;
    }[]
  >([]);
  const [cargandoMensajeros, setCargandoMensajeros] = useState(false);

  // Pestaña y filtros
  const [tabActiva, setTabActiva] = useState<"en_ruta" | "entregados" | "todos">("en_ruta");
  const [busqueda, setBusqueda] = useState("");
  const [filtroPago, setFiltroPago] = useState<string>("todos");

  // Modal de Nuevo Pedido
  const [modalNuevoPedido, setModalNuevoPedido] = useState(false);
  const [destino, setDestino] = useState("");
  const [destinatarioNombre, setDestinatarioNombre] = useState("");
  const [destinatarioTelefono, setDestinatarioTelefono] = useState("");
  const [numeroFactura, setNumeroFactura] = useState("");
  const [metodoPago, setMetodoPago] = useState<string>("efectivo");
  const [valorCobrar, setValorCobrar] = useState<string>("");
  const [vueltasDe, setVueltasDe] = useState<string>("");
  const [tipoPaquete, setTipoPaquete] = useState<string>("Comida / Alimentos");
  const [prioridad, setPrioridad] = useState<"normal" | "urgente">("normal");
  const [nota, setNota] = useState("");
  const [guardandoPedido, setGuardandoPedido] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState("");

  // Modal de Fotos
  const [fotoModal, setFotoModal] = useState<{ url: string; titulo: string } | null>(null);

  // Estados para visualización de ruta GPS en vivo
  const [pedidoRutaActiva, setPedidoRutaActiva] = useState<{
    pedido: PedidoCliente;
    coords: UbicacionCoords | null;
    mensajeroNombre?: string;
  } | null>(null);
  const [mensajeroGpsModal, setMensajeroGpsModal] = useState<{
    usuario: string;
    nombre: string;
    coords: UbicacionCoords | null;
  } | null>(null);
  const [ubicacionesMensajeros, setUbicacionesMensajeros] = useState<Record<string, UbicacionCoords>>({});

  // Mensaje de éxito temporal
  const [toastExito, setToastExito] = useState<string | null>(null);

  function mostrarToast(msg: string) {
    setToastExito(msg);
    setTimeout(() => setToastExito(null), 3500);
  }

  // Cargar datos iniciales del comercio
  useEffect(() => {
    async function inicializar() {
      const clientesObj = await leerClientes();
      setTodosClientes(clientesObj || {});
      
      // Si el cliente pasado por props no existe directamente, tomar el primero o crear alias
      if (clienteNombre && clientesObj && !clientesObj[clienteNombre]) {
        // Buscar coincidencia insensible
        const encontrado = Object.keys(clientesObj).find(
          c => c.toLowerCase() === clienteNombre.toLowerCase() || 
               clienteNombre.toLowerCase().includes(c.toLowerCase())
        );
        if (encontrado) {
          setClienteActual(encontrado);
        } else {
          const primer = Object.keys(clientesObj)[0];
          if (primer) setClienteActual(primer);
        }
      }

      setCargando(false);
    }
    inicializar();
  }, [clienteNombre]);

  // Suscribirse a los pedidos del comercio en tiempo real
  useEffect(() => {
    if (!clienteActual) return;

    // Carga inicial
    leerPedidosComercio(clienteActual).then((lista) => {
      setPedidos(lista || []);
    });

    // Suscripción reactiva
    const unsubPedidos = suscribirListaAppData<PedidoCliente>(
      `agilk-pedidos-comercio:${clienteActual}`,
      (remotos) => {
        if (remotos) {
          setPedidos(remotos);
        }
      }
    );

    // Suscripción a turnos activos y ubicaciones en tiempo real
    const unsubsUbicaciones: (() => void)[] = [];

    const unsubTurnos = suscribirTurnosActivosTodos((listaTurnos) => {
      setTurnosActivos(listaTurnos);
      listaTurnos.forEach(({ usuario, turno }) => {
        if (turno.coords) {
          setUbicacionesMensajeros((prev) => ({ ...prev, [usuario]: turno.coords! }));
        }
        leerPerfil(usuario).then((p) => {
          if (p) {
            setPerfilesMensajeros((prev) => ({ ...prev, [usuario]: p }));
          }
        });

        // Suscribirse activamente a la geolocalización del mensajero (actualizada cada 30s)
        const unsubUbi = suscribirUbicacion(usuario, (coordsActualizadas) => {
          if (coordsActualizadas) {
            setUbicacionesMensajeros((prev) => ({ ...prev, [usuario]: coordsActualizadas }));
          }
        });
        unsubsUbicaciones.push(unsubUbi);
      });
    });

    return () => {
      unsubPedidos();
      unsubTurnos();
      unsubsUbicaciones.forEach((u) => u());
    };
  }, [clienteActual]);

  // Cargar lista completa de mensajeros de este comercio (activos e históricos del día)
  useEffect(() => {
    let activo = true;
    async function cargarMensajeros() {
      if (!clienteActual) return;
      setCargandoMensajeros(true);
      try {
        const lista = await leerMensajerosDeComercio(clienteActual);
        if (activo) {
          setMensajerosComercio(lista);
        }
      } catch (e) {
        console.error("Error cargando mensajeros de comercio", e);
      } finally {
        if (activo) setCargandoMensajeros(false);
      }
    }
    cargarMensajeros();
    const timer = setInterval(cargarMensajeros, 7000);
    return () => {
      activo = false;
      clearInterval(timer);
    };
  }, [clienteActual, turnosActivos]);

  // Identificar el mensajero en turno activo para este comercio
  const mensajeroEnSede = useMemo(() => {
    if (!clienteActual || turnosActivos.length === 0) return null;
    const match = turnosActivos.find(
      (t) => t.turno.activo && t.turno.cliente.toLowerCase() === clienteActual.toLowerCase()
    );
    if (!match) return null;
    const perfil = perfilesMensajeros[match.usuario];
    return {
      usuario: match.usuario,
      turno: match.turno,
      nombreCompleto: perfil?.nombres 
        ? `${perfil.nombres} ${perfil.apellidos || ""}`.trim() 
        : `@${match.usuario}`,
      telefono: perfil?.telefono || "",
    };
  }, [clienteActual, turnosActivos, perfilesMensajeros]);

  // Métricas del día para el comercio
  const metricas = useMemo(() => {
    const hoyStr = new Date().toISOString().slice(0, 10);
    const pedidosHoy = pedidos.filter((p) => {
      const fechaP = p.creadoTs ? new Date(p.creadoTs).toISOString().slice(0, 10) : "";
      return fechaP === hoyStr;
    });

    const enRuta = pedidosHoy.filter((p) => p.estado === "en_ruta" || p.estado === "saliendo" || p.estado === "pendiente");
    const entregados = pedidosHoy.filter((p) => p.estado === "entregado");
    
    let totalEfectivo = 0;
    let totalDatafono = 0;
    let totalTransferencia = 0;
    let totalYaPagado = 0;

    pedidosHoy.forEach((p) => {
      const val = typeof p.valorCobrar === "number" ? p.valorCobrar : parseFloat(p.valorCobrar || "0") || 0;
      if (p.metodoPago === "efectivo") totalEfectivo += val;
      else if (p.metodoPago === "datafono") totalDatafono += val;
      else if (p.metodoPago === "transferencia") totalTransferencia += val;
      else if (p.metodoPago === "ya_pagado") totalYaPagado += val;
    });

    const totalCobrado = totalEfectivo + totalDatafono + totalTransferencia;

    return {
      totalHoy: pedidosHoy.length,
      enRutaCount: enRuta.length,
      entregadosCount: entregados.length,
      totalEfectivo,
      totalDatafono,
      totalTransferencia,
      totalYaPagado,
      totalCobrado,
    };
  }, [pedidos]);

  // Filtrado de pedidos según búsqueda y pestaña
  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      // Filtro por pestaña
      if (tabActiva === "en_ruta") {
        if (p.estado !== "en_ruta" && p.estado !== "saliendo" && p.estado !== "pendiente") return false;
      } else if (tabActiva === "entregados") {
        if (p.estado !== "entregado") return false;
      }

      // Filtro por método de pago
      if (filtroPago !== "todos" && p.metodoPago !== filtroPago) {
        return false;
      }

      // Filtro de búsqueda
      if (!busqueda.trim()) return true;
      const q = busqueda.toLowerCase().trim();
      const coincideDestino = p.destino.toLowerCase().includes(q);
      const coincideNombre = p.destinatarioNombre?.toLowerCase().includes(q);
      const coincideTel = p.destinatarioTelefono?.includes(q);
      const coincideFactura = p.numeroFactura?.toLowerCase().includes(q);
      const coincideMensajero = p.mensajeroAsignado?.toLowerCase().includes(q);

      return coincideDestino || coincideNombre || coincideTel || coincideFactura || coincideMensajero;
    });
  }, [pedidos, tabActiva, filtroPago, busqueda]);

  // Manejador para crear / despachar nuevo pedido
  async function handleCrearPedido(e: React.FormEvent) {
    e.preventDefault();
    setErrorFormulario("");

    if (!destino.trim()) {
      setErrorFormulario("Por favor ingresa la dirección de entrega.");
      return;
    }

    setGuardandoPedido(true);

    try {
      const nuevoPedido = await crearPedidoComercio(clienteActual, {
        cliente: clienteActual,
        destino: destino.trim(),
        destinatarioNombre: destinatarioNombre.trim() || undefined,
        destinatarioTelefono: destinatarioTelefono.trim() || undefined,
        numeroFactura: numeroFactura.trim() || undefined,
        metodoPago,
        valorCobrar: valorCobrar ? Number(valorCobrar.replace(/[^0-9]/g, "")) : undefined,
        vueltasDe: vueltasDe.trim() || undefined,
        tipoPaquete: tipoPaquete.trim() || undefined,
        prioridad,
        nota: nota.trim() || undefined,
        estado: "pendiente",
        mensajeroAsignado: undefined,
      });

      // Actualizar estado local inmediatamente
      setPedidos((prev) => [nuevoPedido, ...prev]);

      // Limpiar formulario y cerrar modal
      setDestino("");
      setDestinatarioNombre("");
      setDestinatarioTelefono("");
      setNumeroFactura("");
      setMetodoPago("efectivo");
      setValorCobrar("");
      setVueltasDe("");
      setPrioridad("normal");
      setNota("");
      setModalNuevoPedido(false);

      mostrarToast(
        mensajeroEnSede || mensajerosComercio.length > 0
          ? `¡Pedido solicitado! Enviado a los mensajeros activos en sede para su aceptación.`
          : "¡Pedido registrado con éxito! Esperando mensajero en sede."
      );
    } catch (err) {
      console.error(err);
      setErrorFormulario("Ocurrió un error al guardar el pedido. Intenta nuevamente.");
    } finally {
      setGuardandoPedido(false);
    }
  }

  // Cancelar un pedido
  async function handleCancelarPedido(id: string) {
    if (!confirm("¿Deseas cancelar este pedido?")) return;
    await actualizarPedidoComercio(clienteActual, id, { estado: "cancelado" });
    setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, estado: "cancelado" } : p)));
    mostrarToast("Pedido cancelado");
  }

  // Duplicar pedido frecuente
  function handleRepetirPedido(p: PedidoCliente) {
    setDestino(p.destino);
    setDestinatarioNombre(p.destinatarioNombre || "");
    setDestinatarioTelefono(p.destinatarioTelefono || "");
    setMetodoPago(p.metodoPago || "efectivo");
    setValorCobrar(p.valorCobrar ? String(p.valorCobrar) : "");
    setTipoPaquete(p.tipoPaquete || "Comida / Alimentos");
    setNota(p.nota || "");
    setModalNuevoPedido(true);
  }

  // Notificar al cliente final por WhatsApp
  function compartirWhatsAppDestinatario(p: PedidoCliente) {
    const tel = p.destinatarioTelefono?.replace(/[^0-9]/g, "");
    if (!tel) {
      alert("Este pedido no tiene número de teléfono registrado del destinatario.");
      return;
    }
    const mensajeroStr = p.mensajeroAsignado ? `Nuestro mensajero @${p.mensajeroAsignado}` : "Nuestro mensajero de Ágil-K";
    const texto = encodeURIComponent(
      `¡Hola ${p.destinatarioNombre || ""}! 👋\n` +
      `Te informamos que tu pedido de *${clienteActual}* ya va en camino con Ágil-K 🛵.\n\n` +
      `📍 *Destino:* ${p.destino}\n` +
      (p.numeroFactura ? `📄 *Orden/Factura:* ${p.numeroFactura}\n` : "") +
      `💳 *Método de pago:* ${p.metodoPago.toUpperCase()}\n` +
      (p.valorCobrar ? `💰 *Valor a cancelar:* $${Number(p.valorCobrar).toLocaleString("es-CO")}\n` : "") +
      (p.vueltasDe ? `💵 *Cambio preparado de:* $${Number(p.vueltasDe).toLocaleString("es-CO")}\n` : "") +
      `\n¡Gracias por tu confianza!`
    );
    window.open(`https://wa.me/57${tel}?text=${texto}`, "_blank");
  }

  // Contactar al mensajero en sede por WhatsApp
  function contactarMensajeroWhatsApp() {
    if (!mensajeroEnSede) return;
    const tel = mensajeroEnSede.telefono?.replace(/[^0-9]/g, "");
    const texto = encodeURIComponent(
      `¡Hola ${mensajeroEnSede.nombreCompleto}! Te escribimos desde *${clienteActual}* sobre los pedidos de hoy.`
    );
    if (tel) {
      window.open(`https://wa.me/57${tel}?text=${texto}`, "_blank");
    } else {
      window.open(`https://wa.me/?text=${texto}`, "_blank");
    }
  }

  // Contactar directamente a cualquier mensajero del comercio
  function contactarMensajeroDirecto(tel?: string, nombre?: string) {
    const cleanTel = (tel || "").replace(/[^0-9]/g, "");
    const texto = encodeURIComponent(
      `¡Hola ${nombre || "compañero"}! Te escribimos desde *${clienteActual}* sobre las entregas de hoy.`
    );
    if (cleanTel) {
      window.open(`https://wa.me/57${cleanTel}?text=${texto}`, "_blank");
    } else {
      window.open(`https://wa.me/?text=${texto}`, "_blank");
    }
  }

  // Solicitar mensajero a Central Ágil-K
  function solicitarMensajeroCentral() {
    const texto = encodeURIComponent(
      `¡Hola Central Ágil-K! 🛵\n` +
      `Les escribimos desde *${clienteActual}*.\n` +
      `Necesitamos solicitar un mensajero de apoyo en nuestra sede para despachar entregas en este momento. ¡Muchas gracias!`
    );
    window.open(`https://wa.me/573104567890?text=${texto}`, "_blank");
  }

  // Exportar pedidos del comercio a CSV
  function exportarCSV() {
    if (pedidos.length === 0) {
      alert("No hay pedidos registrados para exportar.");
      return;
    }

    const headers = [
      "ID",
      "Fecha",
      "Hora",
      "Factura",
      "Destinatario",
      "Telefono",
      "Direccion",
      "Metodo_Pago",
      "Valor_Cobrar",
      "Estado",
      "Mensajero",
      "Duracion_Min",
      "Notas"
    ];

    const rows = pedidos.map((p) => {
      const fechaObj = new Date(p.creadoTs);
      return [
        p.id,
        fechaObj.toLocaleDateString("es-CO"),
        fechaObj.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }),
        `"${p.numeroFactura || ""}"`,
        `"${p.destinatarioNombre || ""}"`,
        `"${p.destinatarioTelefono || ""}"`,
        `"${p.destino.replace(/"/g, '""')}"`,
        p.metodoPago,
        p.valorCobrar || 0,
        p.estado,
        `"${p.mensajeroAsignado || ""}"`,
        p.duracionMin || "",
        `"${(p.nota || "").replace(/"/g, '""')}"`
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Reporte_Entregas_${clienteActual.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    mostrarToast("Reporte CSV descargado con éxito");
  }

  // Generar reporte en PDF con jsPDF
  function exportarPDF() {
    if (pedidos.length === 0) {
      alert("No hay pedidos para generar el reporte en PDF.");
      return;
    }

    const doc = new jsPDF();
    const hoy = new Date().toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" });

    // Cabecera Oficial
    doc.setFillColor(18, 62, 143);
    doc.rect(0, 0, 210, 28, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("ÁGIL-K · REPORTE DE ENTREGAS Y CUADRE", 14, 18);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${hoy}`, 155, 18);

    // Información del Comercio
    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`Comercio: ${clienteActual}`, 14, 38);

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    const dirComercio = todosClientes[clienteActual]?.direccion || "Sede Principal";
    doc.text(`Dirección: ${dirComercio} | Tarifa Horaria: $${(todosClientes[clienteActual]?.tarifaHora || 0).toLocaleString("es-CO")}/h`, 14, 44);

    // Resumen de Métricas
    doc.setDrawColor(225, 230, 239);
    doc.setFillColor(243, 245, 249);
    doc.roundedRect(14, 50, 182, 22, 3, 3, "FD");

    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(`Total Pedidos: ${pedidos.length}`, 20, 60);
    doc.text(`Entregados: ${metricas.entregadosCount}`, 70, 60);
    doc.text(`En Ruta: ${metricas.enRutaCount}`, 115, 60);
    doc.text(`Total Recaudado: $${metricas.totalCobrado.toLocaleString("es-CO")}`, 145, 60);

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.text(`Efectivo: $${metricas.totalEfectivo.toLocaleString("es-CO")}  |  Datáfono: $${metricas.totalDatafono.toLocaleString("es-CO")}  |  Transferencia: $${metricas.totalTransferencia.toLocaleString("es-CO")}`, 20, 67);

    // Tabla de Pedidos
    let y = 82;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(10, 40, 97);
    doc.text("#", 14, y);
    doc.text("Hora", 22, y);
    doc.text("Factura", 34, y);
    doc.text("Destinatario", 55, y);
    doc.text("Dirección de Entrega", 95, y);
    doc.text("Método", 148, y);
    doc.text("Cobro", 168, y);
    doc.text("Estado", 188, y);

    doc.setDrawColor(18, 62, 143);
    doc.setLineWidth(0.5);
    doc.line(14, y + 2, 196, y + 2);
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 24, 39);

    pedidos.slice(0, 30).forEach((p, index) => {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      const horaStr = new Date(p.creadoTs).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
      const cobroStr = p.valorCobrar ? `$${Number(p.valorCobrar).toLocaleString("es-CO")}` : "-";

      doc.text(`${index + 1}`, 14, y);
      doc.text(horaStr, 22, y);
      doc.text(p.numeroFactura || "-", 34, y);
      doc.text((p.destinatarioNombre || "-").slice(0, 18), 55, y);
      doc.text(p.destino.slice(0, 26), 95, y);
      doc.text(p.metodoPago.toUpperCase().slice(0, 8), 148, y);
      doc.text(cobroStr, 168, y);
      doc.text(p.estado.toUpperCase().slice(0, 8), 188, y);

      y += 6;
    });

    // Pie de página
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("Sistema de Despacho Ágil-K · © Juan Esteban Rodríguez Ariza · Cali, Colombia", 14, 290);

    doc.save(`Cuadre_${clienteActual.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`);
    mostrarToast("Reporte PDF generado exitosamente");
  }

  // Compartir cuadre del día por WhatsApp
  function compartirCuadreWhatsApp() {
    const texto = encodeURIComponent(
      `📊 *CUADRE DE ENTREGAS · ${clienteActual.toUpperCase()}*\n` +
      `📅 Fecha: ${new Date().toLocaleDateString("es-CO")}\n\n` +
      `🛵 *Pedidos del Día:* ${metricas.totalHoy}\n` +
      `✅ *Entregados:* ${metricas.entregadosCount}\n` +
      `⏳ *En Ruta:* ${metricas.enRutaCount}\n\n` +
      `💰 *RESUMEN DE RECAUDO:*\n` +
      `💵 Efectivo: $${metricas.totalEfectivo.toLocaleString("es-CO")}\n` +
      `💳 Datáfono: $${metricas.totalDatafono.toLocaleString("es-CO")}\n` +
      `📲 Transferencia: $${metricas.totalTransferencia.toLocaleString("es-CO")}\n` +
      `-------------------------\n` +
      `💲 *TOTAL COBRADO:* $${metricas.totalCobrado.toLocaleString("es-CO")}\n\n` +
      `Generado a través de *Ágil-K Logística Express*`
    );
    window.open(`https://wa.me/?text=${texto}`, "_blank");
  }

  if (cargando) {
    return (
      <div style={shellStyle}>
        <div style={{ ...phoneStyle, justifyContent: "center", alignItems: "center" }}>
          <div style={{ color: TOKENS.blue, fontWeight: 600, fontSize: 14 }}>
            Cargando Portal de Cliente Ágil-K...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={shellStyle} id="cliente-portal-view" className="w-full min-h-screen bg-[#F1F5F9] px-3 py-4 sm:px-6 sm:py-8 font-['Inter'] flex flex-col items-center">
      <div
        id="cliente-phone-container"
        style={{
          width: "100%",
          maxWidth: 1060,
          background: "#FFFFFF",
          borderRadius: 22,
          padding: "24px 28px",
          boxShadow: "0 1px 3px rgba(16,24,40,0.05), 0 10px 25px rgba(16,24,40,0.08)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          boxSizing: "border-box",
        }}
      >
        
        {/* Cabecera Principal del Comercio */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 10,
            borderBottom: `1px solid ${TOKENS.line}`,
          }}
          id="cliente-header"
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ background: "#EEF2FF", padding: 8, borderRadius: 10, color: TOKENS.blue }}>
              <Store size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <h1 style={{ fontSize: 16, fontWeight: 700, color: TOKENS.ink, margin: 0 }}>
                  {clienteActual}
                </h1>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: 6,
                    background: TOKENS.greenBg,
                    color: TOKENS.green,
                  }}
                >
                  COMERCIO
                </span>
              </div>
              <div style={{ fontSize: 11, color: TOKENS.muted, marginTop: 1 }}>
                {todosClientes[clienteActual]?.direccion || "Portal de Despacho & Clientes"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {/* Si existen varios clientes registrados, permitir alternar comercio */}
            {Object.keys(todosClientes).length > 1 && (
              <select
                id="select-comercio-activo"
                value={clienteActual}
                onChange={(e) => setClienteActual(e.target.value)}
                style={{
                  fontSize: 11,
                  padding: "4px 8px",
                  borderRadius: 8,
                  border: `1px solid ${TOKENS.line}`,
                  background: "#fff",
                  color: TOKENS.ink,
                  fontWeight: 600,
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                {Object.keys(todosClientes).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            <button
              id="btn-cliente-logout"
              onClick={onLogout}
              title="Cerrar sesión"
              style={{
                ...iconBtn,
                background: "#FEE2E2",
                color: TOKENS.red,
                border: "none",
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Toast Notificación */}
        {toastExito && (
          <div
            id="cliente-toast"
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

        {/* ======================================================== */}
        {/* SECCIÓN: MENSAJEROS Y TURNOS EN SEDE (ACTIVOS E HISTORIAL) */}
        {/* ======================================================== */}
        <div
          id="seccion-mensajeros-comercio"
          style={{
            ...cardStyle,
            padding: "16px 18px",
            background: "#FAFAFA",
            border: `1.5px solid ${TOKENS.line}`,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: "#EEF2FF",
                  color: TOKENS.blue,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Bike size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: 13.5, fontWeight: 700, color: TOKENS.ink, margin: 0 }}>
                  Mensajeros y Turnos en Sede
                </h3>
                <p style={{ fontSize: 11.5, color: TOKENS.muted, margin: 0 }}>
                  Personal activo o con turno iniciado en tu comercio
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {mensajerosComercio.some((m) => m.enTurnoActivo) ? (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: "#DCFCE7",
                    color: "#166534",
                    border: "1px solid #BBF7D0",
                    padding: "3px 8px",
                    borderRadius: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 4,
                      background: "#22C55E",
                      display: "inline-block",
                      boxShadow: "0 0 0 2px rgba(34, 197, 94, 0.3)",
                    }}
                  />
                  {mensajerosComercio.filter((m) => m.enTurnoActivo).length} Activo(s) en Sede
                </span>
              ) : (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    background: "#F1F5F9",
                    color: TOKENS.muted,
                    padding: "3px 8px",
                    borderRadius: 12,
                  }}
                >
                  Sin mensajero activo ahora
                </span>
              )}

              <button
                id="btn-solicitar-apoyo"
                type="button"
                onClick={solicitarMensajeroCentral}
                style={{
                  ...primaryBtnSm,
                  background: TOKENS.blue,
                  padding: "5px 9px",
                  fontSize: 11,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
                title="Solicitar apoyo a la central de despacho"
              >
                <Phone size={12} />
                <span>Solicitar a Central</span>
              </button>
            </div>
          </div>

          {/* Lista de Mensajeros */}
          {mensajerosComercio.length === 0 ? (
            <div
              style={{
                background: "#fff",
                border: `1px dashed ${TOKENS.line}`,
                borderRadius: 10,
                padding: "16px 14px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 6,
              }}
            >
              <UserCheck size={26} color={TOKENS.muted} />
              <div style={{ fontSize: 12.5, fontWeight: 600, color: TOKENS.ink }}>
                No hay mensajeros registrados con turno en tu sede hoy
              </div>
              <div style={{ fontSize: 11.5, color: TOKENS.muted, maxWidth: 440 }}>
                Cuando un mensajero seleccione <strong>"{clienteActual}"</strong> al iniciar su jornada en su aplicación móvil, aparecerá aquí inmediatamente con su hora de inicio, foto de sede y contacto directo.
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
                gap: 10,
              }}
            >
              {mensajerosComercio.map((m) => {
                const nombreCompleto = m.nombres
                  ? `${m.nombres} ${m.apellidos || ""}`.trim()
                  : `@${m.usuario}`;

                // Formatear hora de inicio
                let horaInicioStr = "";
                let tiempoTranscurridoStr = "";
                const turnoInicioTs = m.turnoActivo?.inicio || (m.turnoActivo as any)?.inicioTs;
                if (turnoInicioTs) {
                  const inicioDate = new Date(turnoInicioTs);
                  horaInicioStr = inicioDate.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
                  const mins = Math.max(0, Math.floor((Date.now() - turnoInicioTs) / (1000 * 60)));
                  const h = Math.floor(mins / 60);
                  const remMins = mins % 60;
                  tiempoTranscurridoStr = h > 0 ? `${h}h ${remMins}m` : `${remMins} min`;
                } else if (m.turnosHoy.length > 0) {
                  const ultimo = m.turnosHoy[m.turnosHoy.length - 1];
                  const ultimoTs = ultimo.inicio || (ultimo as any)?.inicioTs;
                  if (ultimoTs) {
                    const inicioDate = new Date(ultimoTs);
                    horaInicioStr = inicioDate.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
                  }
                }

                return (
                  <div
                    key={m.usuario}
                    id={`card-mensajero-comercio-${m.usuario}`}
                    style={{
                      background: m.enTurnoActivo ? "#F0FDF4" : "#FFFFFF",
                      border: `1.5px solid ${m.enTurnoActivo ? "#86EFAC" : TOKENS.line}`,
                      borderRadius: 12,
                      padding: "12px 14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      boxShadow: m.enTurnoActivo ? "0 2px 8px rgba(34, 197, 94, 0.1)" : "none",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 19,
                            background: m.enTurnoActivo ? TOKENS.green : "#94A3B8",
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            position: "relative",
                            flexShrink: 0,
                          }}
                        >
                          <Bike size={20} />
                          {m.enTurnoActivo && (
                            <span
                              style={{
                                position: "absolute",
                                top: -2,
                                right: -2,
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                background: "#22C55E",
                                border: "2px solid #fff",
                              }}
                            />
                          )}
                        </div>

                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: TOKENS.ink }}>
                              {nombreCompleto}
                            </span>
                            <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 500 }}>
                              (@{m.usuario})
                            </span>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                            {m.enTurnoActivo ? (
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  color: "#166534",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                🟢 En turno activo {horaInicioStr ? `(desde ${horaInicioStr})` : ""}
                              </span>
                            ) : (
                              <span style={{ fontSize: 10.5, color: TOKENS.muted, fontWeight: 500 }}>
                                ⚪ Turno finalizado hoy
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Botones de Contacto Directo y GPS */}
                      <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                        {/* Botón de Ver GPS en Vivo */}
                        <button
                          type="button"
                          onClick={() => {
                            const c = ubicacionesMensajeros[m.usuario] || m.turnoActivo?.coords || null;
                            setMensajeroGpsModal({
                              usuario: m.usuario,
                              nombre: nombreCompleto,
                              coords: c,
                            });
                          }}
                          title={`Ver ubicación GPS en tiempo real de ${nombreCompleto}`}
                          style={{
                            ...iconBtn,
                            width: 30,
                            height: 30,
                            background: "#EFF6FF",
                            color: TOKENS.blue,
                            border: `1px solid #BFDBFE`,
                          }}
                        >
                          <Navigation size={13} />
                        </button>

                        {m.telefono && (
                          <a
                            href={`tel:${m.telefono}`}
                            title={`Llamar a ${nombreCompleto}`}
                            style={{
                              ...iconBtn,
                              width: 30,
                              height: 30,
                              background: "#fff",
                              color: TOKENS.blue,
                              border: `1px solid ${TOKENS.line}`,
                              textDecoration: "none",
                            }}
                          >
                            <Phone size={13} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => contactarMensajeroDirecto(m.telefono, nombreCompleto)}
                          title={`Escribir por WhatsApp a ${nombreCompleto}`}
                          style={{
                            ...iconBtn,
                            width: 30,
                            height: 30,
                            background: "#22C55E",
                            color: "#fff",
                            border: "none",
                          }}
                        >
                          <MessageSquare size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Fila de detalles: tiempo en curso, foto del punto y pedidos asignados */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingTop: 8,
                        borderTop: `1px solid ${m.enTurnoActivo ? "#DCFCE7" : TOKENS.line}`,
                        fontSize: 11,
                        color: TOKENS.muted,
                        flexWrap: "wrap",
                        gap: 6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {tiempoTranscurridoStr && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <Clock size={12} color={TOKENS.blue} />
                            <span>En sede: <strong>{tiempoTranscurridoStr}</strong></span>
                          </span>
                        )}

                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <Package size={12} color="#64748B" />
                          <span>{m.pedidosAsignadosHoyCount} pedido(s) asignados</span>
                        </span>
                      </div>

                      {/* Foto del Punto de Partida si fue tomada al iniciar turno */}
                      {m.fotoPunto ? (
                        <button
                          type="button"
                          onClick={() =>
                            setFotoModal({
                              url: m.fotoPunto!,
                              titulo: `Punto de Partida / Sede - ${nombreCompleto}`,
                            })
                          }
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#EEF2FF",
                            border: "1px solid #C7D2FE",
                            borderRadius: 6,
                            padding: "3px 6px",
                            color: TOKENS.blue,
                            fontSize: 10.5,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <Camera size={12} />
                          <span>Ver Foto Sede</span>
                        </button>
                      ) : (
                        <span style={{ fontSize: 10, color: "#94A3B8" }}>
                          Sin foto de sede
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Métricas Rápidas del Día */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full" id="metricas-comercio-grid">
          <div style={{ ...cardStyle, padding: "12px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600, textTransform: "uppercase" }}>Total Hoy</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: TOKENS.blueDeep, marginTop: 4 }}>{metricas.totalHoy}</div>
          </div>
          <div style={{ ...cardStyle, padding: "12px 14px", textAlign: "center", background: "#FEF3C7", border: "1px solid #FDE68A" }}>
            <div style={{ fontSize: 11, color: "#B45309", fontWeight: 600, textTransform: "uppercase" }}>En Ruta</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#92400E", marginTop: 4 }}>{metricas.enRutaCount}</div>
          </div>
          <div style={{ ...cardStyle, padding: "12px 14px", textAlign: "center", background: "#DCFCE7", border: "1px solid #BBF7D0" }}>
            <div style={{ fontSize: 11, color: "#15803D", fontWeight: 600, textTransform: "uppercase" }}>Entregados</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#166534", marginTop: 4 }}>{metricas.entregadosCount}</div>
          </div>
          <div style={{ ...cardStyle, padding: "12px 14px", textAlign: "center", background: "#EEF2FF", border: "1px solid #C7D2FE" }}>
            <div style={{ fontSize: 11, color: TOKENS.blue, fontWeight: 600, textTransform: "uppercase" }}>Recaudo</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: TOKENS.blueDeep, marginTop: 4 }}>
              ${metricas.totalCobrado.toLocaleString("es-CO")}
            </div>
          </div>
        </div>

        {/* Botón Principal de Nuevo Pedido y Acciones */}
        <div className="flex flex-wrap sm:flex-nowrap gap-2.5 w-full">
          <button
            id="btn-abrir-modal-nuevo-pedido"
            onClick={() => setModalNuevoPedido(true)}
            style={{
              ...primaryBtn,
              flex: 2,
              minWidth: 200,
              padding: "12px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              fontSize: 14,
              boxShadow: "0 4px 14px rgba(18, 62, 143, 0.2)",
            }}
          >
            <Plus size={18} strokeWidth={3} />
            + Solicitar / Despachar Pedido
          </button>

          <div className="flex gap-2">
            <button
              id="btn-cuadre-whatsapp"
              onClick={compartirCuadreWhatsApp}
              title="Compartir Cuadre por WhatsApp"
              style={{
                ...iconBtn,
                background: "#25D366",
                color: "#fff",
                width: 44,
                height: 44,
                borderRadius: 10,
                border: "none",
              }}
            >
              <Share2 size={18} />
            </button>
            
            <button
              id="btn-exportar-csv"
              onClick={exportarCSV}
              title="Exportar a Excel / CSV"
              style={{
                ...iconBtn,
                background: "#fff",
                color: TOKENS.ink,
                border: `1px solid ${TOKENS.line}`,
                width: 44,
                height: 44,
                borderRadius: 10,
              }}
            >
              <Download size={18} />
            </button>

            <button
              id="btn-exportar-pdf"
              onClick={exportarPDF}
              title="Descargar Reporte PDF"
              style={{
                ...iconBtn,
                background: "#fff",
                color: TOKENS.red,
                border: `1px solid ${TOKENS.line}`,
                width: 44,
                height: 44,
                borderRadius: 10,
              }}
            >
              <FileText size={18} />
            </button>
          </div>
        </div>

        {/* Barra de Búsqueda y Filtros */}
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              size={15}
              style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: TOKENS.muted }}
            />
            <input
              id="input-buscar-pedidos-comercio"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar destino, cliente, #factura..."
              style={{ ...inputStyle, paddingLeft: 32, fontSize: 12, height: 36 }}
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: "none", background: "none", cursor: "pointer", color: TOKENS.muted }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            id="select-filtro-metodo-pago"
            value={filtroPago}
            onChange={(e) => setFiltroPago(e.target.value)}
            style={{
              fontSize: 11,
              padding: "0 8px",
              borderRadius: 8,
              border: `1px solid ${TOKENS.line}`,
              background: "#fff",
              color: TOKENS.ink,
              fontWeight: 600,
              outline: "none",
            }}
          >
            <option value="todos">Todos los pagos</option>
            <option value="efectivo">Efectivo</option>
            <option value="datafono">Datáfono</option>
            <option value="transferencia">Transferencia</option>
            <option value="ya_pagado">Ya Pagado</option>
          </select>
        </div>

        {/* Pestañas de Navegación de Pedidos */}
        <div style={tabsRow} id="cliente-pedidos-tabs">
          <button
            id="tab-en-ruta"
            onClick={() => setTabActiva("en_ruta")}
            style={tabBtn(tabActiva === "en_ruta")}
          >
            Activos / En Ruta ({metricas.enRutaCount})
          </button>
          <button
            id="tab-entregados"
            onClick={() => setTabActiva("entregados")}
            style={tabBtn(tabActiva === "entregados")}
          >
            Entregados ({metricas.entregadosCount})
          </button>
          <button
            id="tab-todos"
            onClick={() => setTabActiva("todos")}
            style={tabBtn(tabActiva === "todos")}
          >
            Historial ({pedidos.length})
          </button>
        </div>

        {/* Lista de Pedidos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full" id="pedidos-comercio-lista">
          {pedidosFiltrados.length === 0 ? (
            <div
              className="col-span-full"
              style={{
                ...cardStyle,
                padding: "36px 16px",
                textAlign: "center",
                color: TOKENS.muted,
              }}
            >
              <Package size={36} style={{ margin: "0 auto 8px", opacity: 0.35 }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: TOKENS.ink }}>
                {busqueda ? "No se encontraron pedidos con ese criterio" : "No hay pedidos en esta sección"}
              </div>
              <div style={{ fontSize: 11, marginTop: 4 }}>
                Usa el botón superior para solicitar o despachar una nueva entrega.
              </div>
            </div>
          ) : (
            pedidosFiltrados.map((p) => {
              const esEntregado = p.estado === "entregado";
              const esCancelado = p.estado === "cancelado";
              const esEnRuta = p.estado === "en_ruta" || p.estado === "saliendo";
              const esPendiente = p.estado === "pendiente";

              const minutosTranscurridos = p.salidaTs
                ? Math.max(1, Math.round((Date.now() - p.salidaTs) / 60000))
                : Math.max(1, Math.round((Date.now() - p.creadoTs) / 60000));

              return (
                <div
                  key={p.id}
                  id={`pedido-card-${p.id}`}
                  style={{
                    ...cardStyle,
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    borderLeft: `4px solid ${
                      esEntregado ? TOKENS.green : esCancelado ? TOKENS.red : esEnRuta ? "#2563EB" : "#D97706"
                    }`,
                  }}
                >
                  {/* Encabezado de la Tarjeta */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: esEntregado
                              ? TOKENS.greenBg
                              : esCancelado
                              ? TOKENS.redBg
                              : esEnRuta
                              ? "#DBEAFE"
                              : p.rechazadoPor && p.rechazadoPor.length > 0
                              ? "#FEE2E2"
                              : "#FEF3C7",
                            color: esEntregado
                              ? TOKENS.green
                              : esCancelado
                              ? TOKENS.red
                              : esEnRuta
                              ? "#1E40AF"
                              : p.rechazadoPor && p.rechazadoPor.length > 0
                              ? "#DC2626"
                              : "#92400E",
                            textTransform: "uppercase",
                          }}
                        >
                          {esEntregado
                            ? `Entregado (${p.duracionMin || 20}m)`
                            : esCancelado
                            ? "Cancelado"
                            : esEnRuta
                            ? `En Ruta (${minutosTranscurridos}m)${p.mensajeroAsignado ? ` · @${p.mensajeroAsignado}` : ""}`
                            : p.rechazadoPor && p.rechazadoPor.length > 0
                            ? "Declinado · Buscando Mensajero"
                            : "Solicitado · Esperando Aceptación"}
                        </span>

                        {p.prioridad === "urgente" && (
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: "2px 5px",
                              borderRadius: 4,
                              background: "#FEE2E2",
                              color: "#DC2626",
                            }}
                          >
                            URGENTE
                          </span>
                        )}

                        {p.numeroFactura && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: TOKENS.muted }}>
                            #{p.numeroFactura}
                          </span>
                        )}
                      </div>

                      {/* Dirección Destino */}
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: TOKENS.ink,
                          marginTop: 4,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <MapPin size={14} color={TOKENS.blue} />
                        <span>{p.destino}</span>
                      </div>
                    </div>

                    {/* Valor a Cobrar */}
                    {p.valorCobrar ? (
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: TOKENS.blueDeep }}>
                          ${Number(p.valorCobrar).toLocaleString("es-CO")}
                        </div>
                        <div style={{ fontSize: 10, color: TOKENS.muted, textTransform: "capitalize" }}>
                          {p.metodoPago}
                        </div>
                      </div>
                    ) : (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#F1F5F9",
                          color: TOKENS.muted,
                        }}
                      >
                        {p.metodoPago.toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Datos del Destinatario y Mensajero */}
                  <div
                    style={{
                      fontSize: 11.5,
                      color: TOKENS.muted,
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 10,
                      background: "#F8FAFC",
                      padding: "6px 10px",
                      borderRadius: 8,
                    }}
                  >
                    {p.destinatarioNombre && (
                      <div>
                        <strong style={{ color: TOKENS.ink }}>Cliente:</strong> {p.destinatarioNombre}
                      </div>
                    )}
                    {p.destinatarioTelefono && (
                      <div>
                        <strong style={{ color: TOKENS.ink }}>Tel:</strong> {p.destinatarioTelefono}
                      </div>
                    )}
                    {p.mensajeroAsignado && (
                      <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                        <Bike size={12} color={TOKENS.blue} />
                        <strong style={{ color: TOKENS.ink }}>Mensajero:</strong> @{p.mensajeroAsignado}
                      </div>
                    )}
                    {p.vueltasDe && (
                      <div>
                        <strong style={{ color: TOKENS.ink }}>Cambio de:</strong> ${Number(p.vueltasDe).toLocaleString("es-CO")}
                      </div>
                    )}
                  </div>

                  {/* Notas o Instrucciones */}
                  {p.nota && (
                    <div style={{ fontSize: 11, color: "#4B5563", fontStyle: "italic", paddingLeft: 4 }}>
                      "{p.nota}"
                    </div>
                  )}

                  {/* Barra de Acciones del Pedido */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 4,
                      paddingTop: 6,
                      borderTop: `1px solid ${TOKENS.line}`,
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      {/* Visualizar Ruta GPS en Vivo */}
                      <button
                        type="button"
                        onClick={() => {
                          const mensajero = p.mensajeroAsignado || mensajeroEnSede?.usuario;
                          const c = (mensajero && ubicacionesMensajeros[mensajero]) || (mensajeroEnSede?.turno?.coords) || null;
                          setPedidoRutaActiva({
                            pedido: p,
                            coords: c,
                            mensajeroNombre: mensajero,
                          });
                        }}
                        title="Visualizar ruta y posición GPS del mensajero en tiempo real"
                        style={{
                          background: "#EFF6FF",
                          border: "1px solid #BFDBFE",
                          borderRadius: 6,
                          padding: "3px 8px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          color: "#2563EB",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Navigation size={11} className="text-blue-600 animate-pulse" />
                        <span>Ver Ruta GPS</span>
                      </button>

                      {/* Enlace a Google Maps */}
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.destino)}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Ver en Google Maps"
                        style={{
                          fontSize: 11,
                          color: TOKENS.blue,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                          fontWeight: 600,
                        }}
                      >
                        <ExternalLink size={12} />
                        Mapa
                      </a>

                      {/* Notificar por WhatsApp al cliente destinatario */}
                      {p.destinatarioTelefono && !esCancelado && (
                        <button
                          onClick={() => compartirWhatsAppDestinatario(p)}
                          title="Enviar WhatsApp de confirmación al cliente final"
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#16A34A",
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <Send size={12} />
                          Avisar Destinatario
                        </button>
                      )}

                      {/* Visualizar fotos de entrega o comprobantes */}
                      {(p.foto || p.fotoDatafono) && (
                        <button
                          onClick={() => setFotoModal({
                            url: p.foto || p.fotoDatafono || "",
                            titulo: `Comprobante Entrega - ${p.destino}`
                          })}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: TOKENS.blue,
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <Camera size={12} />
                          Ver Foto
                        </button>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 6 }}>
                      {/* Repetir Pedido */}
                      <button
                        onClick={() => handleRepetirPedido(p)}
                        title="Duplicar o repetir pedido"
                        style={{
                          background: "#F1F5F9",
                          border: `1px solid ${TOKENS.line}`,
                          borderRadius: 6,
                          padding: "3px 7px",
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                          color: TOKENS.ink,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <RotateCcw size={11} />
                        Repetir
                      </button>

                      {/* Cancelar pedido si no ha sido entregado */}
                      {!esEntregado && !esCancelado && (
                        <button
                          onClick={() => handleCancelarPedido(p.id)}
                          style={{
                            background: "#FEE2E2",
                            border: "none",
                            borderRadius: 6,
                            padding: "3px 7px",
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                            color: TOKENS.red,
                          }}
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal: Despachar / Nuevo Pedido Express */}
        {modalNuevoPedido && (
          <div
            id="modal-nuevo-pedido-comercio"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              background: "rgba(15, 23, 42, 0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: 16,
              backdropFilter: "blur(4px)",
            }}
          >
            <div
              style={{
                ...cardStyle,
                maxWidth: 440,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: 18,
                borderRadius: 16,
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              }}
            >
              {/* Header Modal */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: TOKENS.blueDeep, margin: 0 }}>
                    Solicitar Entrega Express
                  </h3>
                  <div style={{ fontSize: 11, color: TOKENS.muted }}>
                    Comercio: <strong>{clienteActual}</strong>
                  </div>
                </div>
                <button
                  onClick={() => setModalNuevoPedido(false)}
                  style={{ ...iconBtn, background: TOKENS.paper }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Mensajero asignado aviso */}
              <div
                style={{
                  background: mensajeroEnSede ? "#F0FDF4" : "#FEF3C7",
                  border: `1px solid ${mensajeroEnSede ? "#BBF7D0" : "#FDE68A"}`,
                  padding: "8px 10px",
                  borderRadius: 8,
                  fontSize: 11.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <Bike size={16} color={mensajeroEnSede ? TOKENS.green : "#B45309"} />
                <span>
                  {mensajeroEnSede
                    ? `Se asignará automáticamente a @${mensajeroEnSede.usuario} (${mensajeroEnSede.nombreCompleto}).`
                    : "No hay mensajero en turno ahora. El pedido quedará en cola para asignación."}
                </span>
              </div>

              {/* Formulario */}
              <form onSubmit={handleCrearPedido} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Dirección de Entrega */}
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                    Dirección de Entrega (Destino) *
                  </label>
                  <input
                    id="input-pedido-destino"
                    value={destino}
                    onChange={(e) => setDestino(e.target.value)}
                    placeholder="Ej. Calle 100 # 15-30, Apto 502"
                    required
                    style={inputStyle}
                  />
                </div>

                {/* Datos del Destinatario */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      Nombre Destinatario
                    </label>
                    <input
                      id="input-pedido-destinatario"
                      value={destinatarioNombre}
                      onChange={(e) => setDestinatarioNombre(e.target.value)}
                      placeholder="Ej. Laura Gómez"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      Teléfono WhatsApp
                    </label>
                    <input
                      id="input-pedido-telefono"
                      type="tel"
                      value={destinatarioTelefono}
                      onChange={(e) => setDestinatarioTelefono(e.target.value)}
                      placeholder="Ej. 3123456789"
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Factura / Tipo de Paquete */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      # Factura / Comanda
                    </label>
                    <input
                      id="input-pedido-factura"
                      value={numeroFactura}
                      onChange={(e) => setNumeroFactura(e.target.value)}
                      placeholder="Ej. FAC-1045"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      Tipo de Paquete
                    </label>
                    <select
                      id="select-pedido-tipo"
                      value={tipoPaquete}
                      onChange={(e) => setTipoPaquete(e.target.value)}
                      style={{ ...inputStyle, background: "#fff" }}
                    >
                      <option value="Comida / Alimentos">Comida / Alimentos</option>
                      <option value="Medicamentos / Farmacia">Medicamentos / Farmacia</option>
                      <option value="Documentos / Valija">Documentos / Valija</option>
                      <option value="Ropa / Paquete Frágil">Ropa / Paquete Frágil</option>
                      <option value="Mercancía General">Mercancía General</option>
                    </select>
                  </div>
                </div>

                {/* Método de Pago y Valor */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      Método de Pago
                    </label>
                    <select
                      id="select-pedido-metodo-pago"
                      value={metodoPago}
                      onChange={(e) => setMetodoPago(e.target.value)}
                      style={{ ...inputStyle, background: "#fff" }}
                    >
                      <option value="efectivo">Efectivo contraentrega</option>
                      <option value="datafono">Datáfono inalámbrico</option>
                      <option value="transferencia">Transferencia Nequi/Daviplata</option>
                      <option value="ya_pagado">Ya Pagado (Solo entregar)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      Valor a Cobrar ($)
                    </label>
                    <input
                      id="input-pedido-valor-cobrar"
                      type="text"
                      value={valorCobrar}
                      onChange={(e) => setValorCobrar(e.target.value)}
                      placeholder="Ej. 35000"
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Cambio / Vueltas si es efectivo */}
                {metodoPago === "efectivo" && (
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                      ¿Con cuánto paga el cliente? (Para llevar cambio exacto)
                    </label>
                    <input
                      id="input-pedido-vueltas"
                      value={vueltasDe}
                      onChange={(e) => setVueltasDe(e.target.value)}
                      placeholder="Ej. Paga con $50.000 (llevar $15.000 de cambio)"
                      style={inputStyle}
                    />
                  </div>
                )}

                {/* Prioridad */}
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                    Prioridad de Entrega
                  </label>
                  <div style={{ display: "flex", gap: 10 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer" }}>
                      <input
                        type="radio"
                        name="prioridad"
                        value="normal"
                        checked={prioridad === "normal"}
                        onChange={() => setPrioridad("normal")}
                      />
                      Normal
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer", color: TOKENS.red, fontWeight: 600 }}>
                      <input
                        type="radio"
                        name="prioridad"
                        value="urgente"
                        checked={prioridad === "urgente"}
                        onChange={() => setPrioridad("urgente")}
                      />
                      ¡Urgente / Despacho Inmediato!
                    </label>
                  </div>
                </div>

                {/* Notas Especiales */}
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: TOKENS.ink, display: "block", marginBottom: 3 }}>
                    Instrucciones / Notas para el Mensajero
                  </label>
                  <textarea
                    id="input-pedido-nota"
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    placeholder="Ej. Timbrar citófono 502, solicitar firma en portería o pedir cédula..."
                    rows={2}
                    style={{ ...inputStyle, resize: "none" }}
                  />
                </div>

                {errorFormulario && (
                  <div style={{ color: TOKENS.red, fontSize: 11, fontWeight: 600 }}>
                    {errorFormulario}
                  </div>
                )}

                {/* Botones de acción */}
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <button
                    type="button"
                    onClick={() => setModalNuevoPedido(false)}
                    style={{
                      flex: 1,
                      padding: "10px",
                      borderRadius: 8,
                      border: `1px solid ${TOKENS.line}`,
                      background: TOKENS.paper,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    id="btn-confirmar-despacho"
                    disabled={guardandoPedido}
                    style={{
                      ...primaryBtn,
                      flex: 2,
                      padding: "10px",
                      fontSize: 13,
                      opacity: guardandoPedido ? 0.7 : 1,
                    }}
                  >
                    {guardandoPedido ? "Despachando..." : "Confirmar y Despachar Pedido"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Foto Ampliada */}
        {fotoModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              background: "rgba(0,0,0,0.8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 10000,
              padding: 20,
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 14,
                maxWidth: 480,
                width: "100%",
                maxHeight: "85vh",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: TOKENS.ink, margin: 0 }}>
                  {fotoModal.titulo}
                </h4>
                <button
                  onClick={() => setFotoModal(null)}
                  style={{ ...iconBtn, background: TOKENS.paper }}
                >
                  <X size={16} />
                </button>
              </div>

              <div
                style={{
                  width: "100%",
                  maxHeight: "70vh",
                  overflow: "hidden",
                  borderRadius: 10,
                  background: "#000",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <img
                  src={fotoModal.url}
                  alt="Comprobante"
                  style={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain" }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Modal: Visualización de Ruta GPS en Vivo del Pedido */}
        {pedidoRutaActiva && (
          <div
            id="modal-ruta-gps-pedido"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              background: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 10000,
              padding: 16,
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 18,
                padding: 18,
                maxWidth: 580,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)",
                border: "1px solid #E2E8F0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background: "#EFF6FF",
                      color: "#2563EB",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Navigation size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: 16, fontWeight: 800, color: TOKENS.ink, margin: 0 }}>
                      Ruta GPS en Tiempo Real
                    </h4>
                    <span style={{ fontSize: 11, color: TOKENS.muted }}>
                      Ubicación satelital del mensajero actualizada cada 30 segundos
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPedidoRutaActiva(null)}
                  style={{ ...iconBtn, background: TOKENS.paper }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Ficha descriptiva de la entrega */}
              <div
                style={{
                  background: "#F8FAFC",
                  borderRadius: 12,
                  padding: 12,
                  border: `1px solid ${TOKENS.line}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                  <span style={{ color: TOKENS.ink, fontWeight: 700 }}>
                    Destino: <span style={{ fontWeight: 500 }}>{pedidoRutaActiva.pedido.destino}</span>
                  </span>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: pedidoRutaActiva.pedido.estado === "entregado" ? "#DCFCE7" : "#FEF3C7",
                      color: pedidoRutaActiva.pedido.estado === "entregado" ? "#16A34A" : "#D97706",
                    }}
                  >
                    {pedidoRutaActiva.pedido.estado === "entregado" ? "Entregado" : "En Camino / En Ruta"}
                  </span>
                </div>

                {pedidoRutaActiva.mensajeroNombre && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, color: TOKENS.ink }}>
                    <Bike size={14} color={TOKENS.blue} />
                    <span>
                      Mensajero a cargo: <strong>@{pedidoRutaActiva.mensajeroNombre}</strong>
                    </span>
                  </div>
                )}
                {pedidoRutaActiva.pedido.destinatarioTelefono && (
                  <div style={{ fontSize: 11, color: TOKENS.muted }}>
                    Contacto destinatario: {pedidoRutaActiva.pedido.destinatarioTelefono}
                  </div>
                )}
              </div>

              {/* Mapa de la ruta con destino */}
              <LiveGPSMap
                coords={
                  (pedidoRutaActiva.mensajeroNombre && ubicacionesMensajeros[pedidoRutaActiva.mensajeroNombre]) ||
                  (mensajeroEnSede?.usuario && ubicacionesMensajeros[mensajeroEnSede.usuario]) ||
                  pedidoRutaActiva.coords ||
                  null
                }
                usuario={pedidoRutaActiva.mensajeroNombre || "Mensajero"}
                destino={pedidoRutaActiva.pedido.destino}
                altura={320}
                zoom={15}
              />
            </div>
          </div>
        )}

        {/* Modal: Ubicación GPS en Vivo del Mensajero */}
        {mensajeroGpsModal && (
          <div
            id="modal-gps-mensajero"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              background: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 10000,
              padding: 16,
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 18,
                padding: 18,
                maxWidth: 560,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)",
                border: "1px solid #E2E8F0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background: "#EFF6FF",
                      color: "#2563EB",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Navigation size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: 16, fontWeight: 800, color: TOKENS.ink, margin: 0 }}>
                      Ubicación en Vivo · {mensajeroGpsModal.nombre}
                    </h4>
                    <span style={{ fontSize: 11, color: TOKENS.muted }}>
                      GPS satelital transmitiendo cada 30 segundos
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMensajeroGpsModal(null)}
                  style={{ ...iconBtn, background: TOKENS.paper }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Mapa GPS en vivo */}
              <LiveGPSMap
                coords={ubicacionesMensajeros[mensajeroGpsModal.usuario] || mensajeroGpsModal.coords}
                usuario={mensajeroGpsModal.nombre}
                altura={320}
                zoom={15}
              />
            </div>
          </div>
        )}

        <CopyrightFooter />
      </div>
    </div>
  );
}
