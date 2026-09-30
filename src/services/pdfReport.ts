import { jsPDF } from "jspdf";
import { moneda } from "../components/Common";

export interface TurnoDetalleReporte {
  fecha: string;
  cliente: string;
  inicioHora: string;
  finHora: string;
  duracionMin: number;
  horas: number;
  tarifa: number;
  subtotal: number;
}

export interface EntregaDetalleReporte {
  fecha: string;
  cliente: string;
  destino: string;
  metodoPago: string;
  duracionMin: number;
}

export interface ClienteResumenReporte {
  cliente: string;
  direccion?: string;
  tarifa: number;
  horas: number;
  monto: number;
  turnosCount: number;
  pedidosEntregados: number;
}

export interface DatosReporteMensajero {
  usuario: string;
  nombres?: string;
  apellidos?: string;
  cedula?: string;
  telefono?: string;
  fechaInicio?: string;
  fechaFin?: string;
  totalHoras: number;
  totalMonto: number;
  totalEntregas: number;
  promedioMinPorEntrega: number;
  clientes: ClienteResumenReporte[];
  turnos: TurnoDetalleReporte[];
  entregas: EntregaDetalleReporte[];
}

/**
 * Genera el documento jsPDF con diseño corporativo AGILK de alta calidad
 */
export function generarDocumentoPDF(datos: DatosReporteMensajero): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  let y = margin;

  // Colores corporativos AGILK
  const C_BLUE_DEEP: [number, number, number] = [10, 40, 97]; // #0A2861
  const C_BLUE_PRIMARY: [number, number, number] = [18, 62, 143]; // #123E8F
  const C_BLUE_LIGHT: [number, number, number] = [238, 243, 252]; // #EEF3FC
  const C_INK: [number, number, number] = [15, 23, 42]; // #0F172A
  const C_MUTED: [number, number, number] = [100, 116, 139]; // #64748B
  const C_LINE: [number, number, number] = [226, 232, 240]; // #E2E8F0
  const C_GREEN: [number, number, number] = [5, 150, 105]; // #059669
  const C_AMBER: [number, number, number] = [217, 119, 6]; // #D97706

  const nombreCompleto = datos.nombres
    ? `${datos.nombres} ${datos.apellidos || ""}`.trim()
    : `@${datos.usuario}`;

  const fechaEmision = new Date().toLocaleDateString("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const periodoTexto =
    datos.fechaInicio && datos.fechaFin
      ? `${datos.fechaInicio} al ${datos.fechaFin}`
      : datos.fechaInicio
      ? `Desde ${datos.fechaInicio}`
      : datos.fechaFin
      ? `Hasta ${datos.fechaFin}`
      : "Histórico Completo";

  // Función auxiliar para verificar salto de página
  function checkPageBreak(requiredSpace: number) {
    if (y + requiredSpace > pageHeight - margin - 15) {
      doc.addPage();
      y = margin + 5;
      renderHeaderMini();
    }
  }

  function renderHeaderMini() {
    doc.setFillColor(...C_BLUE_PRIMARY);
    doc.rect(margin, y, contentWidth, 2, "F");
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...C_MUTED);
    doc.text(`AGILK · Reporte Oficial de Rendimiento - Mensajero: ${nombreCompleto}`, margin, y);
    doc.text(`Período: ${periodoTexto}`, pageWidth - margin, y, { align: "right" });
    y += 6;
  }

  // -------------------------------------------------------------
  // 1. ENCABEZADO CORPORATIVO
  // -------------------------------------------------------------
  // Barra superior decorativa
  doc.setFillColor(...C_BLUE_DEEP);
  doc.rect(margin, y, contentWidth, 24, "F");

  // Logo / Título de la empresa
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("AGILK", margin + 6, y + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(183, 199, 234);
  doc.text("LOGÍSTICA & MENSAJERÍA ESPECIALIZADA", margin + 6, y + 16);
  doc.text("Responsabilidad y Confianza", margin + 6, y + 20);

  // Badge derecho de reporte
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text("INFORME DE RENDIMIENTO & LIQUIDACIÓN", pageWidth - margin - 6, y + 10, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(183, 199, 234);
  doc.text(`Emisión: ${fechaEmision}`, pageWidth - margin - 6, y + 16, { align: "right" });
  doc.text(`Ref: REP-${datos.usuario.toUpperCase()}-${Date.now().toString().slice(-6)}`, pageWidth - margin - 6, y + 20, { align: "right" });

  y += 29;

  // -------------------------------------------------------------
  // 2. TARJETA DE DATOS DEL MENSAJERO Y PERÍODO
  // -------------------------------------------------------------
  doc.setFillColor(250, 251, 253);
  doc.setDrawColor(...C_LINE);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, "FD");

  // Borde izquierdo de acento
  doc.setFillColor(...C_BLUE_PRIMARY);
  doc.roundedRect(margin, y, 3, 24, 1, 1, "F");

  // Columna izquierda: Identificación
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...C_INK);
  doc.text(nombreCompleto, margin + 8, y + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...C_MUTED);
  doc.text(`Usuario: @${datos.usuario}`, margin + 8, y + 12);
  doc.text(`Cédula: ${datos.cedula || "No registrada"}`, margin + 8, y + 17);
  doc.text(`Teléfono: ${datos.telefono || "No registrado"}`, margin + 8, y + 21);

  // Columna derecha: Parámetros del reporte
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...C_BLUE_DEEP);
  doc.text("Período evaluado:", pageWidth - margin - 8, y + 7, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...C_INK);
  doc.text(periodoTexto, pageWidth - margin - 8, y + 12, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...C_MUTED);
  doc.text("Estado: Mensajero Verificado Activo", pageWidth - margin - 8, y + 17, { align: "right" });

  y += 29;

  // -------------------------------------------------------------
  // 3. INDICADORES CLAVE (KPIs) - 4 CAJAS EN CUADRÍCULA
  // -------------------------------------------------------------
  const boxGap = 3;
  const boxWidth = (contentWidth - boxGap * 3) / 4;
  const boxHeight = 18;

  const kpis = [
    {
      titulo: "CANTIDAD A PAGAR",
      valor: `${moneda(datos.totalMonto)}`,
      detalle: "Total liquidación COP",
      color: C_GREEN,
    },
    {
      titulo: "PUNTOS TRABAJADOS",
      valor: `${datos.clientes.length} puntos`,
      detalle: "Sedes laboradas",
      color: C_BLUE_DEEP,
    },
    {
      titulo: "PEDIDOS ENTREGADOS",
      valor: `${datos.totalEntregas} pedidos`,
      detalle: "Entregas completadas",
      color: C_AMBER,
    },
    {
      titulo: "HORAS LABORADAS",
      valor: `${datos.totalHoras.toFixed(1)} h`,
      detalle: `${datos.turnos.length} turnos registrados`,
      color: C_BLUE_PRIMARY,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const bx = margin + idx * (boxWidth + boxGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(...C_LINE);
    doc.roundedRect(bx, y, boxWidth, boxHeight, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...C_MUTED);
    doc.text(kpi.titulo, bx + 4, y + 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.valor, bx + 4, y + 11.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...C_MUTED);
    doc.text(kpi.detalle, bx + 4, y + 15.5);
  });

  y += boxHeight + 7;

  // -------------------------------------------------------------
  // 4. TABLA: RESUMEN DE PUNTOS TRABAJADOS & LIQUIDACIÓN
  // -------------------------------------------------------------
  checkPageBreak(40);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_BLUE_DEEP);
  doc.text("1. PUNTOS EN LOS QUE TRABAJÓ, ENTREGAS Y CANTIDAD A PAGAR", margin, y);
  y += 4;

  // Encabezados de tabla
  doc.setFillColor(...C_BLUE_PRIMARY);
  doc.rect(margin, y, contentWidth, 7, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text("Punto / Sede / Cliente", margin + 4, y + 4.8);
  doc.text("Pedidos Entregados", margin + 60, y + 4.8);
  doc.text("Tarifa/Hora", margin + 98, y + 4.8);
  doc.text("Horas", margin + 130, y + 4.8);
  doc.text("Cantidad a Pagar", pageWidth - margin - 4, y + 4.8, { align: "right" });
  y += 7;

  if (datos.clientes.length === 0) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...C_LINE);
    doc.rect(margin, y, contentWidth, 8, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...C_MUTED);
    doc.text("Sin registros de puntos o turnos en el período seleccionado", margin + 4, y + 5.5);
    y += 8;
  } else {
    datos.clientes.forEach((cli, idx) => {
      checkPageBreak(8);
      const isEven = idx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
      doc.setDrawColor(...C_LINE);
      doc.rect(margin, y, contentWidth, 7, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...C_INK);
      doc.text(cli.cliente, margin + 4, y + 4.8);

      doc.setFont("helvetica", "normal");
      doc.text(`${cli.pedidosEntregados || 0} pedidos`, margin + 60, y + 4.8);
      doc.text(`${moneda(cli.tarifa)}/h`, margin + 98, y + 4.8);
      doc.text(`${cli.horas.toFixed(1)} h`, margin + 130, y + 4.8);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C_GREEN);
      doc.text(`${moneda(cli.monto)} COP`, pageWidth - margin - 4, y + 4.8, { align: "right" });

      y += 7;
    });

    // Fila totalizadora
    checkPageBreak(8);
    doc.setFillColor(...C_BLUE_LIGHT);
    doc.setDrawColor(...C_BLUE_PRIMARY);
    doc.rect(margin, y, contentWidth, 8, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...C_BLUE_DEEP);
    doc.text(`TOTALES (${datos.clientes.length} puntos)`, margin + 4, y + 5.2);
    doc.text(`${datos.totalEntregas} pedidos`, margin + 60, y + 5.2);
    doc.text(`${datos.totalHoras.toFixed(1)} h`, margin + 130, y + 5.2);
    doc.setFontSize(8.5);
    doc.setTextColor(...C_GREEN);
    doc.text(`${moneda(datos.totalMonto)} COP`, pageWidth - margin - 4, y + 5.2, { align: "right" });
    y += 12;
  }

  // -------------------------------------------------------------
  // 5. TABLA: HISTORIAL DETALLADO DE TURNOS
  // -------------------------------------------------------------
  checkPageBreak(40);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_BLUE_DEEP);
  doc.text("2. REGISTRO DETALLADO DE TURNOS", margin, y);
  y += 4;

  doc.setFillColor(...C_BLUE_DEEP);
  doc.rect(margin, y, contentWidth, 6.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text("Fecha", margin + 4, y + 4.5);
  doc.text("Cliente", margin + 36, y + 4.5);
  doc.text("Horario (Inicio - Fin)", margin + 85, y + 4.5);
  doc.text("Duración", margin + 130, y + 4.5);
  doc.text("Subtotal", pageWidth - margin - 4, y + 4.5, { align: "right" });
  y += 6.5;

  if (datos.turnos.length === 0) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...C_LINE);
    doc.rect(margin, y, contentWidth, 7, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C_MUTED);
    doc.text("No se registraron turnos en el período seleccionado", margin + 4, y + 4.8);
    y += 9;
  } else {
    datos.turnos.slice(0, 35).forEach((t, idx) => {
      checkPageBreak(6.5);
      const isEven = idx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 249, isEven ? 255 : 250, isEven ? 255 : 251);
      doc.setDrawColor(...C_LINE);
      doc.rect(margin, y, contentWidth, 6, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...C_INK);

      doc.text(t.fecha, margin + 4, y + 4.2);
      doc.text(t.cliente, margin + 36, y + 4.2);
      doc.text(`${t.inicioHora} - ${t.finHora}`, margin + 85, y + 4.2);
      doc.text(`${t.duracionMin} min (${t.horas.toFixed(1)} h)`, margin + 130, y + 4.2);
      doc.text(`${moneda(t.subtotal)}`, pageWidth - margin - 4, y + 4.2, { align: "right" });

      y += 6;
    });

    if (datos.turnos.length > 35) {
      checkPageBreak(6);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(...C_MUTED);
      doc.text(`... y ${datos.turnos.length - 35} turnos adicionales registrados en la plataforma.`, margin + 4, y + 4.5);
      y += 6;
    }
    y += 5;
  }

  // -------------------------------------------------------------
  // 6. TABLA: HISTORIAL DE ENTREGAS REALIZADAS (SI EXISTEN)
  // -------------------------------------------------------------
  if (datos.entregas.length > 0) {
    checkPageBreak(35);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C_BLUE_DEEP);
    doc.text("3. MUESTRA DE ENTREGAS DESPACHADAS", margin, y);
    y += 4;

    doc.setFillColor(71, 85, 105); // Slate
    doc.rect(margin, y, contentWidth, 6.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text("Fecha", margin + 4, y + 4.5);
    doc.text("Cliente", margin + 36, y + 4.5);
    doc.text("Destino", margin + 80, y + 4.5);
    doc.text("Pago", margin + 140, y + 4.5);
    doc.text("Tiempo", pageWidth - margin - 4, y + 4.5, { align: "right" });
    y += 6.5;

    datos.entregas.slice(0, 15).forEach((e, idx) => {
      checkPageBreak(6);
      const isEven = idx % 2 === 0;
      doc.setFillColor(isEven ? 255 : 249, isEven ? 255 : 250, isEven ? 255 : 251);
      doc.setDrawColor(...C_LINE);
      doc.rect(margin, y, contentWidth, 6, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...C_INK);

      doc.text(e.fecha || "-", margin + 4, y + 4.2);
      doc.text(e.cliente || "Sin cliente", margin + 36, y + 4.2);
      
      const destinoTrunc = e.destino ? (e.destino.length > 32 ? e.destino.slice(0, 30) + "…" : e.destino) : "-";
      doc.text(destinoTrunc, margin + 80, y + 4.2);
      doc.text(e.metodoPago || "-", margin + 140, y + 4.2);
      doc.text(`${e.duracionMin || 0} min`, pageWidth - margin - 4, y + 4.2, { align: "right" });

      y += 6;
    });

    if (datos.entregas.length > 15) {
      checkPageBreak(6);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(...C_MUTED);
      doc.text(`... y ${datos.entregas.length - 15} entregas adicionales completadas.`, margin + 4, y + 4.5);
      y += 6;
    }
    y += 6;
  }

  // -------------------------------------------------------------
  // 7. BLOQUE DE FIRMAS Y CERTIFICACIÓN
  // -------------------------------------------------------------
  checkPageBreak(36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...C_MUTED);
  doc.text(
    "Certifico que el reporte de turnos, entregas y horas detallado corresponde fielmente a los registros digitales auditados por AGILK.",
    margin,
    y
  );
  y += 7;

  const sigWidth = (contentWidth - 14) / 2;

  // Firma Mensajero
  doc.setDrawColor(...C_LINE);
  doc.line(margin + 10, y + 14, margin + sigWidth - 10, y + 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...C_INK);
  doc.text(nombreCompleto, margin + sigWidth / 2, y + 18, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...C_MUTED);
  doc.text(`Cédula: ${datos.cedula || "_______________"}`, margin + sigWidth / 2, y + 21.5, { align: "center" });
  doc.text("Firma del Mensajero", margin + sigWidth / 2, y + 25, { align: "center" });

  // Firma Administrador AGILK
  const sig2X = margin + sigWidth + 14;
  doc.setDrawColor(...C_LINE);
  doc.line(sig2X + 10, y + 14, sig2X + sigWidth - 10, y + 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...C_INK);
  doc.text("Administración y Operaciones AGILK", sig2X + sigWidth / 2, y + 18, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...C_MUTED);
  doc.text("Aprobación y Liquidación Autorizada", sig2X + sigWidth / 2, y + 21.5, { align: "center" });
  doc.text("Portal AGILK · Confianza y Responsabilidad", sig2X + sigWidth / 2, y + 25, { align: "center" });

  // -------------------------------------------------------------
  // PIE DE PÁGINA EN TODAS LAS PÁGINAS
  // -------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...C_LINE);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...C_MUTED);
    doc.text("AGILK · Sistema Logístico · © Juan Esteban Rodríguez Ariza · Cali, Colombia", margin, pageHeight - 7);
    doc.text(`Página ${p} de ${totalPages}`, pageWidth / 2, pageHeight - 7, { align: "center" });
    doc.text(`Generado: ${fechaEmision}`, pageWidth - margin, pageHeight - 7, { align: "right" });
  }

  return doc;
}

/**
 * Descarga directamente el archivo PDF
 */
export function descargarReportePDF(datos: DatosReporteMensajero): void {
  const doc = generarDocumentoPDF(datos);
  const nombreLimpio = datos.usuario.toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const fechaStr = new Date().toISOString().split("T")[0];
  doc.save(`reporte-agilk-${nombreLimpio}-${fechaStr}.pdf`);
}
