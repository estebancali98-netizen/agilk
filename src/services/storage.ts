import {
  UserAccount,
  UserProfile,
  Cliente,
  TurnoRegistro,
  EntregaRegistro,
  UbicacionCoords,
  DashboardMetricsData,
  EntregaDiaChartData,
  HorasMensajeroChartData,
  HorasClienteChartData,
  RawTurnoItem,
  RawEntregaItem,
  MensajeroInfo,
  ClienteInfo,
  NotificacionItem,
  ConfiguracionNotificaciones,
  ConfiguracionFotos,
  CONFIG_FOTOS_DEFAULT,
  Pedido,
  PedidoCliente,
  NovedadItem,
  TipoNovedad,
  TurnoActivoState,
} from "../types";
import { db, auth } from "../firebase";
import { doc, getDoc, setDoc, deleteDoc, collection, onSnapshot, query, Unsubscribe } from "firebase/firestore";

// Tipo de operaciones Firestore para trazabilidad
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path,
  };
  console.warn("Firestore Operation Notice:", JSON.stringify(errInfo));
}

// Helper para sanitizar claves Firestore (reemplazar caracteres no permitidos como / o .)
function sanitizarDocId(id: string): string {
  return id.replace(/[\/\\\.]/g, "_");
}

// Adapter para fallback y caché local inmediato
export const storageAdapter = {
  get: async (key: string): Promise<{ value: string } | null> => {
    try {
      if (typeof window === "undefined" || !window.localStorage) return null;
      const val = localStorage.getItem(key);
      return val !== null ? { value: val } : null;
    } catch {
      return null;
    }
  },
  set: async (key: string, val: string): Promise<boolean> => {
    try {
      if (typeof window === "undefined" || !window.localStorage) return false;
      localStorage.setItem(key, val);
      return true;
    } catch {
      return false;
    }
  },
};

export function hashSimple(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
}

// Lectura sincronizada con Firestore y caché local
export async function leerLista<T = any>(clave: string): Promise<T[]> {
  try {
    const docId = sanitizarDocId(clave);
    const docRef = doc(db, "app_data", docId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const cloudData = snap.data();
      const lista = (cloudData?.lista as T[]) || [];
      await storageAdapter.set(clave, JSON.stringify(lista));
      return lista;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `app_data/${clave}`);
  }

  // Fallback a almacenamiento local
  try {
    const r = await storageAdapter.get(clave);
    return r ? JSON.parse(r.value) : [];
  } catch {
    return [];
  }
}

// Guardado simultáneo en Firestore y caché local
export async function guardarLista<T = any>(clave: string, lista: T[]): Promise<boolean> {
  // Guardar en local primero para reactividad instantánea
  await storageAdapter.set(clave, JSON.stringify(lista));

  try {
    const docId = sanitizarDocId(clave);
    const docRef = doc(db, "app_data", docId);
    await setDoc(docRef, { lista, actualizadoTs: Date.now() }, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `app_data/${clave}`);
    return true;
  }
}

// Lectura de objeto con Firestore
export async function leerObjeto<T = Record<string, any>>(clave: string): Promise<T> {
  try {
    const docId = sanitizarDocId(clave);
    const docRef = doc(db, "app_data", docId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const cloudData = snap.data();
      const obj = (cloudData?.data as T) || (cloudData as unknown as T);
      await storageAdapter.set(clave, JSON.stringify(obj));
      return obj;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `app_data/${clave}`);
  }

  try {
    const r = await storageAdapter.get(clave);
    return r ? (JSON.parse(r.value) as T) : ({} as T);
  } catch {
    return {} as T;
  }
}

// Guardado de objeto en Firestore
export async function guardarObjeto<T = Record<string, any>>(clave: string, obj: T): Promise<boolean> {
  await storageAdapter.set(clave, JSON.stringify(obj));

  try {
    const docId = sanitizarDocId(clave);
    const docRef = doc(db, "app_data", docId);
    await setDoc(docRef, { data: obj, actualizadoTs: Date.now() }, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `app_data/${clave}`);
    return true;
  }
}

export async function leerPerfil(usuario: string): Promise<UserProfile> {
  try {
    const docRef = doc(db, "perfiles", sanitizarDocId(usuario));
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const perfil = snap.data() as UserProfile;
      await storageAdapter.set(`agilk-perfil:${usuario}`, JSON.stringify(perfil));
      return perfil;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `perfiles/${usuario}`);
  }
  return leerObjeto<UserProfile>(`agilk-perfil:${usuario}`);
}

export async function guardarPerfil(usuario: string, perfil: UserProfile): Promise<boolean> {
  await guardarObjeto(`agilk-perfil:${usuario}`, perfil);
  try {
    const docRef = doc(db, "perfiles", sanitizarDocId(usuario));
    await setDoc(docRef, { ...perfil, usuario, actualizadoTs: Date.now() }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `perfiles/${usuario}`);
  }
  return true;
}

export async function leerUbicacion(usuario: string): Promise<UbicacionCoords | null> {
  try {
    const docRef = doc(db, "ubicaciones", sanitizarDocId(usuario));
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const c = snap.data() as UbicacionCoords;
      await storageAdapter.set(`agilk-ubicacion:${usuario}`, JSON.stringify(c));
      return c;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `ubicaciones/${usuario}`);
  }

  try {
    const r = await storageAdapter.get(`agilk-ubicacion:${usuario}`);
    return r ? JSON.parse(r.value) : null;
  } catch {
    return null;
  }
}

export async function guardarUbicacion(usuario: string, coords: UbicacionCoords): Promise<void> {
  try {
    await storageAdapter.set(`agilk-ubicacion:${usuario}`, JSON.stringify(coords));
  } catch {
    // best-effort local
  }

  try {
    const docRef = doc(db, "ubicaciones", sanitizarDocId(usuario));
    await setDoc(docRef, { ...coords, usuario, ts: coords.ts || Date.now() }, { merge: true });
    
    // También reflejar en turnos_activos para sincronización inmediata de monitoreo y clientes
    const turnoDocRef = doc(db, "turnos_activos", sanitizarDocId(usuario));
    await setDoc(turnoDocRef, { coords, actualizadoTs: Date.now() }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `ubicaciones/${usuario}`);
  }
}

export function suscribirUbicacion(
  usuario: string,
  callback: (coords: UbicacionCoords | null) => void
): () => void {
  try {
    const docRef = doc(db, "ubicaciones", sanitizarDocId(usuario));
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UbicacionCoords;
          callback(data);
        } else {
          callback(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `ubicaciones/${usuario}`);
      }
    );
  } catch {
    return () => {};
  }
}

export async function registrarMensajero(usuario: string): Promise<boolean> {
  const lista = await leerLista<string>("agilk-mensajeros");
  if (!lista.includes(usuario)) {
    lista.push(usuario);
    return guardarLista("agilk-mensajeros", lista);
  }
  return true;
}

export async function agregarTurno(usuario: string, registro: TurnoRegistro): Promise<boolean> {
  const turnos = await leerLista<TurnoRegistro>(`agilk-turnos:${usuario}`);
  turnos.push(registro);
  const guardado = await guardarLista(`agilk-turnos:${usuario}`, turnos);
  try {
    await verificarYNotificarLimitesHoras();
  } catch (err) {
    console.error("Error al verificar límites tras agregar turno:", err);
  }
  return guardado;
}

export async function agregarEntrega(usuario: string, registro: EntregaRegistro): Promise<boolean> {
  const entregas = await leerLista<EntregaRegistro>(`agilk-entregas:${usuario}`);
  entregas.push(registro);
  const guardado = await guardarLista(`agilk-entregas:${usuario}`, entregas);
  try {
    await crearNotificacionEntrega(usuario, registro);
  } catch (err) {
    console.error("Error al crear notificación tras entrega:", err);
  }
  return guardado;
}

export async function leerClientes(): Promise<Record<string, Cliente>> {
  return leerObjeto<Record<string, Cliente>>("agilk-clientes");
}

export async function guardarClientes(obj: Record<string, Cliente>): Promise<boolean> {
  return guardarObjeto("agilk-clientes", obj);
}

// --------------------------------------------------------
// TURNOS ACTIVOS EN TIEMPO REAL (Firebase Firestore)
// --------------------------------------------------------
export async function guardarTurnoActivo(
  usuario: string,
  turno: Omit<TurnoActivoState, "usuario" | "actualizadoTs"> | null
): Promise<boolean> {
  const docId = sanitizarDocId(usuario);
  if (!turno) {
    // Cerrar turno activo
    await storageAdapter.set(`agilk-turno-activo:${usuario}`, JSON.stringify(null));
    try {
      const docRef = doc(db, "turnos_activos", docId);
      await setDoc(docRef, { usuario, activo: false, finTs: Date.now(), actualizadoTs: Date.now() }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `turnos_activos/${usuario}`);
    }
    return true;
  }

  const turnoData: TurnoActivoState = {
    ...turno,
    usuario,
    activo: true,
    actualizadoTs: Date.now(),
  };

  await storageAdapter.set(`agilk-turno-activo:${usuario}`, JSON.stringify(turnoData));

  try {
    const docRef = doc(db, "turnos_activos", docId);
    await setDoc(docRef, turnoData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `turnos_activos/${usuario}`);
  }

  return true;
}

export async function leerTurnoActivo(usuario: string): Promise<TurnoActivoState | null> {
  try {
    const docId = sanitizarDocId(usuario);
    const docRef = doc(db, "turnos_activos", docId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as TurnoActivoState;
      if (data && data.activo) {
        await storageAdapter.set(`agilk-turno-activo:${usuario}`, JSON.stringify(data));
        return data;
      } else {
        await storageAdapter.set(`agilk-turno-activo:${usuario}`, JSON.stringify(null));
        return null;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `turnos_activos/${usuario}`);
  }

  try {
    const local = await storageAdapter.get(`agilk-turno-activo:${usuario}`);
    return local ? JSON.parse(local.value) : null;
  } catch {
    return null;
  }
}

export function suscribirTurnoActivo(
  usuario: string,
  callback: (turno: TurnoActivoState | null) => void
): () => void {
  try {
    const docId = sanitizarDocId(usuario);
    const docRef = doc(db, "turnos_activos", docId);
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as TurnoActivoState;
          if (data && data.activo) {
            storageAdapter.set(`agilk-turno-activo:${usuario}`, JSON.stringify(data));
            callback(data);
          } else {
            storageAdapter.set(`agilk-turno-activo:${usuario}`, JSON.stringify(null));
            callback(null);
          }
        } else {
          callback(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `turnos_activos/${usuario}`);
      }
    );
  } catch {
    return () => {};
  }
}

export function suscribirTurnosActivosTodos(
  callback: (turnos: { usuario: string; turno: TurnoActivoState }[]) => void
): () => void {
  try {
    const colRef = collection(db, "turnos_activos");
    return onSnapshot(
      colRef,
      (snap) => {
        const resultado: { usuario: string; turno: TurnoActivoState }[] = [];
        snap.forEach((d) => {
          const t = d.data() as TurnoActivoState;
          if (t && t.activo && t.usuario) {
            resultado.push({ usuario: t.usuario, turno: t });
          }
        });
        callback(resultado);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "turnos_activos");
      }
    );
  } catch {
    return () => {};
  }
}

// Suscripción reactiva a cualquier lista en app_data (ej. agilk-pedidos-locales:usuario, agilk-novedades, etc.)
export function suscribirListaAppData<T = any>(
  clave: string,
  callback: (lista: T[]) => void
): () => void {
  try {
    const docId = sanitizarDocId(clave);
    const docRef = doc(db, "app_data", docId);
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const cloudData = snap.data();
          const lista = (cloudData?.lista as T[]) || [];
          storageAdapter.set(clave, JSON.stringify(lista));
          callback(lista);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `app_data/${clave}`);
      }
    );
  } catch {
    return () => {};
  }
}

// Suscripción reactiva a cualquier objeto en app_data
export function suscribirObjetoAppData<T = any>(
  clave: string,
  callback: (obj: T) => void
): () => void {
  try {
    const docId = sanitizarDocId(clave);
    const docRef = doc(db, "app_data", docId);
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const cloudData = snap.data();
          const obj = (cloudData?.data as T) || (cloudData as unknown as T);
          storageAdapter.set(clave, JSON.stringify(obj));
          callback(obj);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `app_data/${clave}`);
      }
    );
  } catch {
    return () => {};
  }
}

// --------------------------------------------------------
// NOVEDADES E INCIDENCIAS DE RUTA (Varado, Esperando, etc.)
// --------------------------------------------------------
export async function registrarNovedad(
  datos: Omit<NovedadItem, "id" | "fechaLegible">
): Promise<NovedadItem> {
  const ts = datos.timestamp || Date.now();
  const id = `nov_${ts}_${Math.random().toString(36).slice(2, 7)}`;
  const fechaLegible = new Date(ts).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });

  const nuevaNovedad: NovedadItem = {
    ...datos,
    id,
    fechaLegible,
  };

  const lista = await leerLista<NovedadItem>("agilk-novedades");
  const actualizada = [nuevaNovedad, ...lista];
  await guardarLista("agilk-novedades", actualizada);

  // Notificar al admin si es una novedad importante
  try {
    const notificaciones = await leerNotificaciones();
    const nuevaNotif: NotificacionItem = {
      id: `notif_nov_${id}`,
      tipo: "sistema" as any,
      titulo: `Novedad de ruta: ${datos.label}`,
      mensaje: `${datos.usuario} reportó "${datos.label}" ${datos.destino ? `en ${datos.destino}` : ""} (${datos.cliente || "Directo"})${datos.nota ? ` - Nota: ${datos.nota}` : ""}`,
      usuario: datos.usuario,
      nombreMensajero: datos.usuario,
      cliente: datos.cliente,
      destino: datos.destino,
      fechaIso: new Date(ts).toISOString(),
      leida: false,
      prioridad: datos.tipo === "varado" ? "urgente" : "alerta",
    };
    await guardarNotificaciones([nuevaNotif, ...notificaciones]);
    const config = await leerConfiguracionNotificaciones();
    if (config.alertaSonora) {
      reproducirSonidoNotificacion();
    }
  } catch (err) {
    console.warn("Aviso al notificar novedad:", err);
  }

  return nuevaNovedad;
}

export async function leerNovedades(usuario?: string): Promise<NovedadItem[]> {
  const lista = await leerLista<NovedadItem>("agilk-novedades");
  if (usuario) {
    return lista.filter((n) => n.usuario === usuario);
  }
  return lista;
}

// --------------------------------------------------------
// GESTIÓN DE PEDIDOS DESDE EL MÓDULO DE CLIENTES / COMERCIOS
// --------------------------------------------------------
export async function leerPedidosComercio(cliente: string): Promise<PedidoCliente[]> {
  return leerLista<PedidoCliente>(`agilk-pedidos-comercio:${cliente}`);
}

export async function guardarPedidosComercio(cliente: string, pedidos: PedidoCliente[]): Promise<boolean> {
  return guardarLista<PedidoCliente>(`agilk-pedidos-comercio:${cliente}`, pedidos);
}

// Lectura de todos los pedidos solicitados/pendientes en la plataforma
export async function leerTodosPedidosPendientes(clienteFiltro?: string): Promise<PedidoCliente[]> {
  try {
    const todos = await leerLista<PedidoCliente>("agilk-pedidos-solicitados-global");
    let pendientes = (todos || []).filter(
      (p) => p && (p.estado === "pendiente" || p.estado === "solicitado")
    );
    if (clienteFiltro && clienteFiltro.trim()) {
      const cLower = clienteFiltro.toLowerCase().trim();
      pendientes = pendientes.filter((p) => p.cliente && p.cliente.toLowerCase().trim() === cLower);
    }
    return pendientes;
  } catch {
    if (clienteFiltro) {
      return leerPedidosComercio(clienteFiltro);
    }
    return [];
  }
}

// Suscripción reactiva global a pedidos pendientes
export function suscribirPedidosPendientesGlobal(
  callback: (pedidos: PedidoCliente[]) => void
): () => void {
  return suscribirListaAppData<PedidoCliente>("agilk-pedidos-solicitados-global", (lista) => {
    if (lista && Array.isArray(lista)) {
      const pendientes = lista.filter(
        (p) => p && (p.estado === "pendiente" || p.estado === "solicitado")
      );
      callback(pendientes);
    } else {
      callback([]);
    }
  });
}

export async function crearPedidoComercio(
  cliente: string,
  datos: Omit<PedidoCliente, "id" | "creadoTs">
): Promise<PedidoCliente> {
  const ts = Date.now();
  const id = `ped_cl_${ts}_${Math.random().toString(36).substring(2, 6)}`;
  const nuevo: PedidoCliente = {
    ...datos,
    id,
    cliente,
    creadoTs: ts,
    estado: "pendiente",
    rechazadoPor: [],
  };

  const lista = await leerPedidosComercio(cliente);
  const nuevaLista = [nuevo, ...lista];
  await guardarPedidosComercio(cliente, nuevaLista);

  // Sincronizar en la lista unificada global de pedidos para que aparezca al instante a todos los mensajeros
  try {
    const listaGlobal = await leerLista<PedidoCliente>("agilk-pedidos-solicitados-global");
    const globalActualizada = [nuevo, ...listaGlobal.filter((p) => p.id !== id)];
    await guardarLista("agilk-pedidos-solicitados-global", globalActualizada);
  } catch (err) {
    console.warn("Aviso al registrar pedido en lista global:", err);
  }

  // Notificación al sistema / admin
  try {
    const notificaciones = await leerNotificaciones();
    const notif: NotificacionItem = {
      id: `notif_ped_cl_${id}`,
      tipo: "entrega_completada",
      titulo: `Nuevo pedido solicitado: ${cliente}`,
      mensaje: `${cliente} ha solicitado entrega a ${nuevo.destino} (${nuevo.metodoPago})${nuevo.valorCobrar ? ` - Cobro: $${nuevo.valorCobrar}` : ""}. En espera de aceptación por mensajero.`,
      usuario: cliente,
      cliente,
      destino: nuevo.destino,
      fechaIso: new Date(ts).toISOString(),
      leida: false,
      prioridad: "info",
    };
    await guardarNotificaciones([notif, ...notificaciones]);
    const cfg = await leerConfiguracionNotificaciones();
    if (cfg.alertaSonora) {
      reproducirSonidoNotificacion();
    }
  } catch (err) {
    console.warn("Aviso al notificar pedido:", err);
  }

  return nuevo;
}

export async function aceptarPedidoComercio(
  cliente: string,
  pedidoId: string,
  mensajeroUsuario: string
): Promise<{ success: boolean; error?: string; pedido?: PedidoCliente }> {
  try {
    const lista = await leerPedidosComercio(cliente);
    const index = lista.findIndex((p) => p.id === pedidoId);
    if (index === -1) {
      return { success: false, error: "El pedido ya no existe" };
    }

    const pedido = lista[index];
    if (pedido.estado !== "pendiente" && pedido.estado !== "solicitado") {
      return {
        success: false,
        error: pedido.mensajeroAsignado
          ? `El pedido ya fue tomado por @${pedido.mensajeroAsignado}`
          : "El pedido ya no está disponible",
      };
    }

    const ts = Date.now();
    const pedidoActualizado: PedidoCliente = {
      ...pedido,
      estado: "en_ruta",
      mensajeroAsignado: mensajeroUsuario,
      salidaTs: ts,
    };

    lista[index] = pedidoActualizado;
    await guardarPedidosComercio(cliente, lista);

    // Sincronizar en la lista unificada global
    try {
      const listaGlobal = await leerLista<PedidoCliente>("agilk-pedidos-solicitados-global");
      const gIndex = listaGlobal.findIndex((p) => p.id === pedidoId);
      if (gIndex !== -1) {
        listaGlobal[gIndex] = pedidoActualizado;
        await guardarLista("agilk-pedidos-solicitados-global", listaGlobal);
      }
    } catch (e) {
      console.warn("Aviso sincronizando aceptación global:", e);
    }

    // Agregar a la lista de pedidos en ruta del turno del mensajero
    const pedidosMensajero = await leerLista<Pedido>(`agilk-pedidos-locales:${mensajeroUsuario}`);
    const maxId = Math.max(0, ...pedidosMensajero.map((p) => p.id)) + 1;
    const nuevoPedidoRuta: Pedido = {
      id: maxId,
      destino: pedido.destino,
      nota: [
        pedido.destinatarioNombre ? `Dest: ${pedido.destinatarioNombre}` : "",
        pedido.destinatarioTelefono ? `Tel: ${pedido.destinatarioTelefono}` : "",
        pedido.numeroFactura ? `#${pedido.numeroFactura}` : "",
        pedido.valorCobrar ? `Cobrar: $${Number(pedido.valorCobrar).toLocaleString("es-CO")}` : "",
        pedido.vueltasDe ? `Cambio: $${Number(pedido.vueltasDe).toLocaleString("es-CO")}` : "",
        pedido.tipoPaquete ? `Tipo: ${pedido.tipoPaquete}` : "",
        pedido.nota || "",
      ].filter(Boolean).join(" · "),
      cliente,
      metodoPago: pedido.metodoPago,
      foto: null,
      fotoDatafono: null,
      observacion: null,
      observacionTs: null,
      novedades: [],
      estado: "saliendo",
      salidaTs: ts,
      entregaTs: null,
      idPedidoCliente: pedido.id,
    };

    await guardarLista(`agilk-pedidos-locales:${mensajeroUsuario}`, [nuevoPedidoRuta, ...pedidosMensajero]);

    // Notificación
    try {
      const perfil = await leerPerfil(mensajeroUsuario);
      const nombreCompleto = perfil?.nombres
        ? `${perfil.nombres} ${perfil.apellidos || ""}`.trim()
        : `@${mensajeroUsuario}`;

      const notificaciones = await leerNotificaciones();
      const notif: NotificacionItem = {
        id: `notif_acepta_${pedidoId}_${ts}`,
        tipo: "entrega_completada",
        titulo: `Pedido aceptado: ${nombreCompleto}`,
        mensaje: `${nombreCompleto} aceptó el pedido de ${cliente} con destino a ${pedido.destino}.`,
        usuario: mensajeroUsuario,
        nombreMensajero: nombreCompleto,
        cliente,
        destino: pedido.destino,
        fechaIso: new Date(ts).toISOString(),
        leida: false,
        prioridad: "info",
      };
      await guardarNotificaciones([notif, ...notificaciones]);
    } catch (e) {
      console.warn("Aviso al registrar notificación de aceptación:", e);
    }

    return { success: true, pedido: pedidoActualizado };
  } catch (err) {
    console.error("Error al aceptar pedido de comercio:", err);
    return { success: false, error: "Error de red al aceptar el pedido" };
  }
}

export async function rechazarPedidoComercio(
  cliente: string,
  pedidoId: string,
  mensajeroUsuario: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const lista = await leerPedidosComercio(cliente);
    const index = lista.findIndex((p) => p.id === pedidoId);
    if (index === -1) {
      return { success: false, error: "El pedido ya no existe" };
    }

    const pedido = lista[index];
    const rechazadoPor = Array.from(new Set([...(pedido.rechazadoPor || []), mensajeroUsuario]));

    lista[index] = {
      ...pedido,
      rechazadoPor,
    };

    await guardarPedidosComercio(cliente, lista);

    // Sincronizar también en lista global
    try {
      const listaGlobal = await leerLista<PedidoCliente>("agilk-pedidos-solicitados-global");
      const gIndex = listaGlobal.findIndex((p) => p.id === pedidoId);
      if (gIndex !== -1) {
        listaGlobal[gIndex] = {
          ...listaGlobal[gIndex],
          rechazadoPor,
        };
        await guardarLista("agilk-pedidos-solicitados-global", listaGlobal);
      }
    } catch (e) {
      console.warn("Aviso al actualizar rechazo global:", e);
    }

    return { success: true };
  } catch (err) {
    console.error("Error al rechazar pedido:", err);
    return { success: false, error: "Error al rechazar pedido" };
  }
}

export async function actualizarPedidoComercio(
  cliente: string,
  pedidoId: string,
  cambios: Partial<PedidoCliente>
): Promise<boolean> {
  const lista = await leerPedidosComercio(cliente);
  const index = lista.findIndex((p) => p.id === pedidoId);
  if (index !== -1) {
    lista[index] = { ...lista[index], ...cambios };
    await guardarPedidosComercio(cliente, lista);
  }

  try {
    const listaGlobal = await leerLista<PedidoCliente>("agilk-pedidos-solicitados-global");
    const gIndex = listaGlobal.findIndex((p) => p.id === pedidoId);
    if (gIndex !== -1) {
      listaGlobal[gIndex] = { ...listaGlobal[gIndex], ...cambios };
      await guardarLista("agilk-pedidos-solicitados-global", listaGlobal);
    }
  } catch (e) {
    console.warn("Aviso al actualizar pedido global:", e);
  }

  return true;
}

export async function eliminarPedidoComercio(cliente: string, pedidoId: string): Promise<boolean> {
  const lista = await leerPedidosComercio(cliente);
  const nueva = lista.filter((p) => p.id !== pedidoId);
  return guardarPedidosComercio(cliente, nueva);
}

export async function eliminarMensajero(usuario: string): Promise<boolean> {
  try {
    const lista = await leerLista<string>("agilk-mensajeros");
    const nuevaLista = lista.filter((u) => u !== usuario);
    await guardarLista("agilk-mensajeros", nuevaLista);

    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    delete cuentas[usuario];
    await guardarObjeto("agilk-cuentas", cuentas);

    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.removeItem(`agilk-perfil:${usuario}`);
      localStorage.removeItem(`agilk-ubicacion:${usuario}`);
      localStorage.removeItem(`agilk-turnos:${usuario}`);
      localStorage.removeItem(`agilk-entregas:${usuario}`);
    }
    return true;
  } catch (err) {
    console.error("Error eliminando mensajero:", err);
    return false;
  }
}

export async function eliminarCliente(nombreCliente: string): Promise<boolean> {
  try {
    const obj = await leerClientes();
    const clienteData = obj[nombreCliente];
    if (clienteData && clienteData.usuarioPortal) {
      const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
      const uKey = clienteData.usuarioPortal.trim().toLowerCase();
      if (cuentas[uKey] && cuentas[uKey].rol === "cliente") {
        delete cuentas[uKey];
        await guardarObjeto("agilk-cuentas", cuentas);
      }
    }
    delete obj[nombreCliente];
    return guardarClientes(obj);
  } catch (err) {
    console.error("Error eliminando cliente:", err);
    return false;
  }
}

export async function guardarNuevoCliente(
  nombre: string,
  tarifa: number,
  direccion?: string,
  usuarioPortal?: string,
  clavePortal?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const nom = nombre.trim();
    if (!nom) {
      return { success: false, error: "El nombre del cliente no puede estar vacío" };
    }
    if (isNaN(tarifa) || tarifa <= 0) {
      return { success: false, error: "La tarifa debe ser un número mayor a cero" };
    }

    const clientes = await leerClientes();
    if (clientes[nom]) {
      return { success: false, error: `Ya existe un cliente registrado como "${nom}"` };
    }

    const uPortal = usuarioPortal?.trim().toLowerCase();
    const cPortal = clavePortal?.trim();

    // Si especificó usuario para el portal, verificar que no colisione con otras cuentas
    if (uPortal) {
      const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
      if (cuentas[uPortal]) {
        return { success: false, error: `El usuario de portal "@${uPortal}" ya está en uso por otra cuenta` };
      }
      if (!cPortal) {
        return { success: false, error: "Debes asignar una contraseña para el usuario del portal" };
      }
      cuentas[uPortal] = {
        hash: hashSimple(cPortal),
        rol: "cliente",
      };
      await guardarObjeto("agilk-cuentas", cuentas);
    }

    clientes[nom] = {
      tarifaHora: tarifa,
      direccion: direccion?.trim() || undefined,
      usuarioPortal: uPortal || undefined,
      clavePortal: cPortal || undefined,
    };

    const ok = await guardarClientes(clientes);
    return ok ? { success: true } : { success: false, error: "Error al guardar cliente en el almacenamiento" };
  } catch (err) {
    console.error("Error guardando nuevo cliente:", err);
    return { success: false, error: "Error inesperado al crear cliente" };
  }
}

export async function modificarCliente(
  nombreOriginal: string,
  nuevoNombre: string,
  nuevaTarifa: number,
  nuevaDireccion?: string,
  usuarioPortal?: string,
  clavePortal?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const nomOrig = nombreOriginal.trim();
    const nomNuevo = nuevoNombre.trim();
    if (!nomNuevo) {
      return { success: false, error: "El nombre del cliente no puede estar vacío" };
    }
    if (isNaN(nuevaTarifa) || nuevaTarifa <= 0) {
      return { success: false, error: "La tarifa debe ser un número mayor a cero" };
    }

    const clientes = await leerClientes();
    const clienteExistente = clientes[nomOrig];

    // Si cambió el nombre y el nuevo ya existe
    if (nomNuevo.toLowerCase() !== nomOrig.toLowerCase() && clientes[nomNuevo]) {
      return { success: false, error: `Ya existe un cliente registrado con el nombre "${nomNuevo}"` };
    }

    const uPortalNuevo = usuarioPortal?.trim().toLowerCase();
    const cPortalNuevo = clavePortal?.trim();
    const uPortalViejo = clienteExistente?.usuarioPortal?.trim().toLowerCase();

    // Actualizar credenciales en agilk-cuentas si corresponde
    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    let cuentasModificadas = false;

    // Si cambió el nombre de usuario del portal, eliminar el anterior
    if (uPortalViejo && uPortalViejo !== uPortalNuevo && cuentas[uPortalViejo]?.rol === "cliente") {
      delete cuentas[uPortalViejo];
      cuentasModificadas = true;
    }

    if (uPortalNuevo) {
      // Verificar colisión con otra cuenta que no sea la de este cliente
      if (cuentas[uPortalNuevo] && uPortalNuevo !== uPortalViejo && cuentas[uPortalNuevo].rol !== "cliente") {
        return { success: false, error: `El usuario de portal "@${uPortalNuevo}" ya pertenece a otro usuario` };
      }
      if (cPortalNuevo) {
        cuentas[uPortalNuevo] = {
          hash: hashSimple(cPortalNuevo),
          rol: "cliente",
        };
        cuentasModificadas = true;
      } else if (clienteExistente?.clavePortal) {
        cuentas[uPortalNuevo] = {
          hash: hashSimple(clienteExistente.clavePortal),
          rol: "cliente",
        };
        cuentasModificadas = true;
      }
    } else if (uPortalViejo && !uPortalNuevo && cuentas[uPortalViejo]?.rol === "cliente") {
      delete cuentas[uPortalViejo];
      cuentasModificadas = true;
    }

    if (cuentasModificadas) {
      await guardarObjeto("agilk-cuentas", cuentas);
    }

    // Actualizar agilk-clientes
    if (nomNuevo !== nomOrig) {
      delete clientes[nomOrig];
    }
    clientes[nomNuevo] = { 
      tarifaHora: nuevaTarifa,
      direccion: nuevaDireccion?.trim() || undefined,
      usuarioPortal: uPortalNuevo || undefined,
      clavePortal: cPortalNuevo || clienteExistente?.clavePortal || undefined,
    };
    await guardarClientes(clientes);

    // Si el nombre cambió, migrar referencias en turnos y entregas de todos los mensajeros
    if (nomNuevo !== nomOrig) {
      const mensajeros = await leerLista<string>("agilk-mensajeros");
      for (const m of mensajeros) {
        // Actualizar turnos
        const turnos = await leerLista<TurnoRegistro>(`agilk-turnos:${m}`);
        let turnosModificados = false;
        const turnosActualizados = turnos.map((t) => {
          if (t.cliente === nomOrig) {
            turnosModificados = true;
            return { ...t, cliente: nomNuevo };
          }
          return t;
        });
        if (turnosModificados) {
          await guardarLista(`agilk-turnos:${m}`, turnosActualizados);
        }

        // Actualizar entregas
        const entregas = await leerLista<EntregaRegistro>(`agilk-entregas:${m}`);
        let entregasModificadas = false;
        const entregasActualizadas = entregas.map((e) => {
          if (e.cliente === nomOrig) {
            entregasModificadas = true;
            return { ...e, cliente: nomNuevo };
          }
          return e;
        });
        if (entregasModificadas) {
          await guardarLista(`agilk-entregas:${m}`, entregasActualizadas);
        }
      }
    }

    return { success: true };
  } catch (err) {
    console.error("Error modificando cliente:", err);
    return { success: false, error: "Error al actualizar el cliente" };
  }
}

export async function leerMensajerosDeComercio(clienteNombre: string): Promise<{
  usuario: string;
  nombres?: string;
  apellidos?: string;
  telefono?: string;
  enTurnoActivo: boolean;
  turnoActivo?: TurnoActivoState | null;
  turnosHoy: TurnoRegistro[];
  fotoPunto?: string | null;
  pedidosAsignadosHoyCount: number;
}[]> {
  try {
    const cliNomLower = clienteNombre.trim().toLowerCase();
    const hoyStr = new Date().toISOString().slice(0, 10);
    const todosMensajeros = await leerLista<string>("agilk-mensajeros");
    const pedidosComercio = await leerPedidosComercio(clienteNombre);

    const resultados = await Promise.all(
      todosMensajeros.map(async (u) => {
        const [perfil, turnoAct, turnos] = await Promise.all([
          leerPerfil(u),
          leerTurnoActivo(u),
          leerLista<TurnoRegistro>(`agilk-turnos:${u}`),
        ]);

        const esActivoAqui = Boolean(
          turnoAct &&
          turnoAct.activo &&
          turnoAct.cliente &&
          turnoAct.cliente.trim().toLowerCase() === cliNomLower
        );

        const turnosHoyComercio = turnos.filter((t) => {
          const tCli = (t.cliente || "").trim().toLowerCase();
          const tInicio = t.inicio || (t as any).inicioTs;
          const tFecha = t.fecha || (tInicio ? new Date(tInicio).toISOString().slice(0, 10) : "");
          return tCli === cliNomLower && tFecha === hoyStr;
        });

        // Contar pedidos asignados a este mensajero hoy en este comercio
        const pedidosHoyCount = pedidosComercio.filter((p) => {
          const pFecha = p.creadoTs ? new Date(p.creadoTs).toISOString().slice(0, 10) : "";
          return (p.mensajeroAsignado === u || p.mensajeroAsignado?.toLowerCase() === u.toLowerCase()) && pFecha === hoyStr;
        }).length;

        const fotoPunto = esActivoAqui ? turnoAct?.fotoPunto : turnosHoyComercio[turnosHoyComercio.length - 1]?.fotoPunto || null;

        return {
          usuario: u,
          nombres: perfil?.nombres,
          apellidos: perfil?.apellidos,
          telefono: perfil?.telefono,
          enTurnoActivo: esActivoAqui,
          turnoActivo: esActivoAqui ? turnoAct : null,
          turnosHoy: turnosHoyComercio,
          fotoPunto: fotoPunto || null,
          pedidosAsignadosHoyCount: pedidosHoyCount,
        };
      })
    );

    // Retornar mensajeros que estén activos actualmente O hayan tenido turno hoy en este comercio
    return resultados.filter((m) => m.enTurnoActivo || m.turnosHoy.length > 0);
  } catch (err) {
    console.error("Error leyendo mensajeros de comercio:", err);
    return [];
  }
}

export async function modificarMensajero(
  usuario: string,
  datos: {
    nombres?: string;
    apellidos?: string;
    cedula?: string;
    telefono?: string;
    nuevoPassword?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const u = usuario.trim();
    if (!u) return { success: false, error: "Usuario inválido" };

    // 1. Actualizar perfil
    const perfilActual = await leerPerfil(u);
    const nuevoPerfil: UserProfile = {
      ...perfilActual,
      nombres: datos.nombres !== undefined ? datos.nombres.trim() : perfilActual.nombres,
      apellidos: datos.apellidos !== undefined ? datos.apellidos.trim() : perfilActual.apellidos,
      cedula: datos.cedula !== undefined ? datos.cedula.trim() : perfilActual.cedula,
      telefono: datos.telefono !== undefined ? datos.telefono.trim() : perfilActual.telefono,
    };
    await guardarPerfil(u, nuevoPerfil);

    // 2. Si se especificó una nueva contraseña, actualizarla
    if (datos.nuevoPassword && datos.nuevoPassword.trim()) {
      const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
      if (cuentas[u]) {
        cuentas[u].hash = hashSimple(datos.nuevoPassword.trim());
        await guardarObjeto("agilk-cuentas", cuentas);
      }
    }

    return { success: true };
  } catch (err) {
    console.error("Error modificando mensajero:", err);
    return { success: false, error: "Error al actualizar datos del mensajero" };
  }
}

export async function modificarAdmin(
  usuario: string,
  nuevoPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const u = usuario.trim();
    if (!u) return { success: false, error: "Usuario inválido" };
    if (!nuevoPassword || !nuevoPassword.trim()) {
      return { success: false, error: "La contraseña no puede estar vacía" };
    }

    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    if (!cuentas[u]) {
      return { success: false, error: "La cuenta de administrador no existe" };
    }
    cuentas[u].hash = hashSimple(nuevoPassword.trim());
    await guardarObjeto("agilk-cuentas", cuentas);

    return { success: true };
  } catch (err) {
    console.error("Error modificando admin:", err);
    return { success: false, error: "Error al actualizar contraseña del administrador" };
  }
}

export async function crearCuentaAdmin(usuario: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const u = usuario.trim().toLowerCase();
    if (!u || !password) {
      return { success: false, error: "Usuario y contraseña requeridos" };
    }
    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    if (cuentas[u]) {
      return { success: false, error: "Ese nombre de usuario ya existe" };
    }
    cuentas[u] = {
      hash: hashSimple(password),
      rol: "admin",
    };
    const ok = await guardarObjeto("agilk-cuentas", cuentas);
    return ok ? { success: true } : { success: false, error: "Error al guardar en almacenamiento" };
  } catch (err) {
    return { success: false, error: "Error inesperado" };
  }
}

export async function leerAdministradores(): Promise<string[]> {
  try {
    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    return Object.entries(cuentas)
      .filter(([_, cuenta]) => cuenta.rol === "admin")
      .map(([user]) => user);
  } catch {
    return [];
  }
}

export async function eliminarCuentaAdmin(usuario: string): Promise<boolean> {
  try {
    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    delete cuentas[usuario];
    return guardarObjeto("agilk-cuentas", cuentas);
  } catch {
    return false;
  }
}

// Inicialización de datos para pruebas inmediatas si está vacío
export async function inicializarDatosDemo(): Promise<void> {
  try {
    const cuentas = await leerObjeto<Record<string, UserAccount>>("agilk-cuentas");
    let cuentasModificadas = false;

    // Garantizar que siempre exista la cuenta de administrador principal
    if (!cuentas["admin"] || cuentas["admin"].rol !== "admin") {
      cuentas["admin"] = {
        hash: hashSimple("admin123"),
        rol: "admin",
      };
      cuentasModificadas = true;
    }

    if (!cuentas["administrador"]) {
      cuentas["administrador"] = {
        hash: hashSimple("admin123"),
        rol: "admin",
      };
      cuentasModificadas = true;
    }

    // Crear un mensajero por defecto con clave '123456' si no existe
    if (!cuentas["carlos"]) {
      cuentas["carlos"] = {
        hash: hashSimple("123456"),
        rol: "mensajero",
      };
      cuentasModificadas = true;
    }

    // Crear cuentas demo de cliente comercial
    if (!cuentas["cliente_casona"]) {
      cuentas["cliente_casona"] = {
        hash: hashSimple("123456"),
        rol: "cliente",
      };
      cuentasModificadas = true;
    }
    if (!cuentas["cliente_sanjorge"]) {
      cuentas["cliente_sanjorge"] = {
        hash: hashSimple("123456"),
        rol: "cliente",
      };
      cuentasModificadas = true;
    }

    if (cuentasModificadas) {
      await guardarObjeto("agilk-cuentas", cuentas);
    }

      await guardarPerfil("carlos", {
        nombres: "Carlos Andrés",
        apellidos: "Gómez Pérez",
        cedula: "1020304050",
        telefono: "3104567890",
      });
      await registrarMensajero("carlos");

      // Clientes por defecto
      const clientesExistentes = await leerClientes();
      if (!clientesExistentes || Object.keys(clientesExistentes).length === 0) {
        await guardarClientes({
          "Restaurante La Casona": {
            tarifaHora: 14000,
            direccion: "Calle 72 # 10-34, Chapinero",
            usuarioPortal: "cliente_casona",
            clavePortal: "123456",
          },
          "Farmacias San Jorge": {
            tarifaHora: 12500,
            direccion: "Av. Boyacá # 116-50",
            usuarioPortal: "cliente_sanjorge",
            clavePortal: "123456",
          },
          "Boutique Bella Moda": {
            tarifaHora: 13000,
            direccion: "Calle 93 # 12-45",
            usuarioPortal: "cliente_bellamoda",
            clavePortal: "123456",
          },
        });
      }

      // Añadir una ubicación demo inicial para carlos (Bogotá centro)
      await guardarUbicacion("carlos", {
        lat: 4.60971,
        lng: -74.08175,
        ts: Date.now() - 1000 * 60 * 15,
      });

      // Añadir turnos y entregas de demostración para métricas
      const turnosCarlos = await leerLista(`agilk-turnos:carlos`);
      if (turnosCarlos.length === 0) {
        const diaMs = 24 * 60 * 60 * 1000;
        const ahora = Date.now();

        // Turnos y entregas para carlos distribuidos en varios días y clientes
        await agregarTurno("carlos", {
          cliente: "Restaurante La Casona",
          inicio: ahora - 1000 * 60 * 60 * 4,
          fin: ahora - 1000 * 60 * 60 * 1,
          duracionMin: 180,
        });
        await agregarEntrega("carlos", {
          destino: "Calle 72 # 10-34, Of 502",
          cliente: "Restaurante La Casona",
          metodoPago: "efectivo",
          duracionMin: 22,
          fecha: new Date(ahora - 1000 * 60 * 60 * 2).toISOString(),
        });
        await agregarEntrega("carlos", {
          destino: "Carrera 15 # 85-20, Apto 301",
          cliente: "Restaurante La Casona",
          metodoPago: "transferencia",
          duracionMin: 18,
          fecha: new Date(ahora - 1000 * 60 * 60 * 1.5).toISOString(),
        });

        // Ayer
        await agregarTurno("carlos", {
          cliente: "Farmacias San Jorge",
          inicio: ahora - diaMs - 1000 * 60 * 60 * 5,
          fin: ahora - diaMs - 1000 * 60 * 60 * 2,
          duracionMin: 180,
        });
        await agregarEntrega("carlos", {
          destino: "Av. Boyacá # 116-50",
          cliente: "Farmacias San Jorge",
          metodoPago: "datafono",
          duracionMin: 25,
          fecha: new Date(ahora - diaMs - 1000 * 60 * 60 * 4).toISOString(),
        });
        await agregarEntrega("carlos", {
          destino: "Calle 127 # 19-20",
          cliente: "Farmacias San Jorge",
          metodoPago: "efectivo",
          duracionMin: 19,
          fecha: new Date(ahora - diaMs - 1000 * 60 * 60 * 3).toISOString(),
        });

        // Hace 2 días
        await agregarTurno("carlos", {
          cliente: "Boutique Bella Moda",
          inicio: ahora - 2 * diaMs - 1000 * 60 * 60 * 6,
          fin: ahora - 2 * diaMs - 1000 * 60 * 60 * 3,
          duracionMin: 180,
        });
        await agregarEntrega("carlos", {
          destino: "Calle 93 # 12-45",
          cliente: "Boutique Bella Moda",
          metodoPago: "transferencia",
          duracionMin: 28,
          fecha: new Date(ahora - 2 * diaMs - 1000 * 60 * 60 * 5).toISOString(),
        });

        // Registrar segundo mensajero demo 'mateo' para comparar en gráficos
        cuentas["mateo"] = {
          hash: hashSimple("123456"),
          rol: "mensajero",
        };
        await guardarObjeto("agilk-cuentas", cuentas);
        await guardarPerfil("mateo", {
          nombres: "Mateo",
          apellidos: "Suárez Rivas",
          cedula: "1098765432",
          telefono: "3127894561",
        });
        await registrarMensajero("mateo");
        await guardarUbicacion("mateo", {
          lat: 4.65312,
          lng: -74.05784,
          ts: Date.now() - 1000 * 60 * 25,
        });

        await agregarTurno("mateo", {
          cliente: "Restaurante La Casona",
          inicio: ahora - 1000 * 60 * 60 * 5,
          fin: ahora - 1000 * 60 * 60 * 2,
          duracionMin: 180,
        });
        await agregarEntrega("mateo", {
          destino: "Calle 100 # 15-30",
          cliente: "Restaurante La Casona",
          metodoPago: "efectivo",
          duracionMin: 20,
          fecha: new Date(ahora - 1000 * 60 * 60 * 3.5).toISOString(),
        });
        await agregarTurno("mateo", {
          cliente: "Farmacias San Jorge",
          inicio: ahora - 3 * diaMs - 1000 * 60 * 60 * 4,
          fin: ahora - 3 * diaMs - 1000 * 60 * 60 * 1,
          duracionMin: 180,
        });
        await agregarEntrega("mateo", {
          destino: "Carrera 7 # 67-10",
          cliente: "Farmacias San Jorge",
          metodoPago: "transferencia",
          duracionMin: 15,
          fecha: new Date(ahora - 3 * diaMs - 1000 * 60 * 60 * 2).toISOString(),
        });
      }

      // Inicializar pedidos de comercio demo para Restaurante La Casona si aún no existen
      const pedidosCasona = await leerPedidosComercio("Restaurante La Casona");
      if (pedidosCasona.length === 0) {
        const ahora = Date.now();
        await guardarPedidosComercio("Restaurante La Casona", [
          {
            id: "ped_cl_demo_1",
            cliente: "Restaurante La Casona",
            destino: "Calle 72 # 10-34, Of 502",
            destinatarioNombre: "Dra. Carolina Martínez",
            destinatarioTelefono: "3119876543",
            numeroFactura: "FAC-1082",
            metodoPago: "efectivo",
            valorCobrar: 48000,
            vueltasDe: "50000",
            tipoPaquete: "Alimentos calientes",
            prioridad: "normal",
            nota: "Llevar cambio de $50.000, solicitar firma en portería",
            estado: "entregado",
            mensajeroAsignado: "carlos",
            creadoTs: ahora - 1000 * 60 * 75,
            salidaTs: ahora - 1000 * 60 * 60,
            entregaTs: ahora - 1000 * 60 * 38,
            duracionMin: 22,
          },
          {
            id: "ped_cl_demo_2",
            cliente: "Restaurante La Casona",
            destino: "Carrera 15 # 85-20, Apto 301",
            destinatarioNombre: "Juan Sebastián Rojas",
            destinatarioTelefono: "3154321098",
            numeroFactura: "FAC-1083",
            metodoPago: "transferencia",
            valorCobrar: 62000,
            tipoPaquete: "Alimentos calientes",
            prioridad: "urgente",
            nota: "Timbrar citófono 301. Pago ya verificado por Nequi",
            estado: "en_ruta",
            mensajeroAsignado: "carlos",
            creadoTs: ahora - 1000 * 60 * 35,
            salidaTs: ahora - 1000 * 60 * 20,
            duracionMin: 20,
          },
          {
            id: "ped_cl_demo_3",
            cliente: "Restaurante La Casona",
            destino: "Calle 93 # 14-20, Piso 4",
            destinatarioNombre: "Mariana Silva",
            destinatarioTelefono: "3208765432",
            numeroFactura: "FAC-1084",
            metodoPago: "datafono",
            valorCobrar: 85000,
            tipoPaquete: "Combo ejecutivo gourmet",
            prioridad: "normal",
            nota: "Llevar datáfono inalámbrico cargado",
            estado: "pendiente",
            creadoTs: ahora - 1000 * 60 * 12,
          },
        ]);
      }

      // Inicializar notificaciones demo si aún no existen
      const notifsExistentes = await leerLista("agilk-notificaciones");
      if (notifsExistentes.length === 0) {
        const ahora = Date.now();
        await guardarLista("agilk-notificaciones", [
          {
            id: `demo_notif_entrega_1`,
            tipo: "entrega_completada",
            titulo: "Entrega completada: Carlos Mendoza",
            mensaje: "Carlos Mendoza completó entrega en Calle 72 # 10-34, Of 502 para Restaurante La Casona (22 min, Efectivo)",
            usuario: "carlos",
            nombreMensajero: "Carlos Mendoza",
            cliente: "Restaurante La Casona",
            destino: "Calle 72 # 10-34, Of 502",
            metodoPago: "efectivo",
            duracionMin: 22,
            fechaIso: new Date(ahora - 1000 * 60 * 45).toISOString(),
            leida: false,
            prioridad: "info",
          },
          {
            id: `demo_notif_limite_1`,
            tipo: "limite_horas",
            titulo: "Límite de jornada alcanzado: Carlos Mendoza",
            mensaje: "Carlos Mendoza ha registrado 8.0h de turno acumuladas. Ha alcanzado el límite de jornada predefinido (8.0h).",
            usuario: "carlos",
            nombreMensajero: "Carlos Mendoza",
            horasTrabajadas: 8.0,
            limiteHoras: 8.0,
            fechaIso: new Date(ahora - 1000 * 60 * 120).toISOString(),
            leida: false,
            prioridad: "alerta",
          },
        ]);
      }

      // Ejecutar autolimpieza semanal de fotos si corresponde
      try {
        const configFotos = await leerConfiguracionFotos();
        if (configFotos.autoLimpiezaSemanal) {
          const diaMs = 24 * 60 * 60 * 1000;
          const ultima = configFotos.ultimaLimpiezaTs || 0;
          // Si no se ha limpiado en las últimas 24 horas, ejecutar revisión
          if (Date.now() - ultima > diaMs) {
            await purgarFotografiasAntiguas(configFotos.diasRetencion || 7);
          }
        }
      } catch (err) {
        console.warn("Aviso en verificación de autolimpieza de fotos:", err);
      }
  } catch (e) {
    console.error("Error inicializando datos demo:", e);
  }
}

// --------------------------------------------------------
// GESTIÓN Y LIMPIEZA DE ALMACENAMIENTO DE FOTOGRAFÍAS
// --------------------------------------------------------
export async function leerConfiguracionFotos(): Promise<ConfiguracionFotos> {
  try {
    const cfg = await leerObjeto<ConfiguracionFotos>("agilk-config-fotos");
    if (cfg && typeof cfg.autoLimpiezaSemanal === "boolean") {
      return {
        autoLimpiezaSemanal: cfg.autoLimpiezaSemanal,
        diasRetencion: typeof cfg.diasRetencion === "number" ? cfg.diasRetencion : CONFIG_FOTOS_DEFAULT.diasRetencion,
        exigirFotoTurno: typeof cfg.exigirFotoTurno === "boolean" ? cfg.exigirFotoTurno : CONFIG_FOTOS_DEFAULT.exigirFotoTurno,
        ultimaLimpiezaTs: cfg.ultimaLimpiezaTs,
      };
    }
  } catch (err) {
    console.warn("Error leyendo configuración de fotos:", err);
  }
  return CONFIG_FOTOS_DEFAULT;
}

export async function guardarConfiguracionFotos(cfg: ConfiguracionFotos): Promise<boolean> {
  return guardarObjeto("agilk-config-fotos", cfg);
}

/**
 * Purga de fotografías antiguas (por defecto > 7 días / semanal)
 * Conserva el 100% de los datos históricos de turnos, horas, métricas, tarifas, rutas y notas,
 * eliminando únicamente los strings pesados de fotografías para ahorrar almacenamiento en Firestore y LocalStorage.
 */
export async function purgarFotografiasAntiguas(diasRetencion = 7): Promise<{
  turnosLimpiados: number;
  entregasLimpiadas: number;
  pedidosLimpiados: number;
  totalFotosEliminadas: number;
}> {
  const limiteTs = Date.now() - diasRetencion * 24 * 60 * 60 * 1000;
  let turnosLimpiados = 0;
  let entregasLimpiadas = 0;
  let pedidosLimpiados = 0;

  try {
    const mensajeros = await leerLista<string>("agilk-mensajeros");

    for (const m of mensajeros) {
      // 1. Limpieza de fotos en turnos cerrados
      const turnos = await leerLista<TurnoRegistro>(`agilk-turnos:${m}`);
      let modTurnos = false;
      const turnosActualizados = turnos.map((t) => {
        if (t.fotoPunto && t.inicio && t.inicio < limiteTs) {
          modTurnos = true;
          turnosLimpiados++;
          return { ...t, fotoPunto: null };
        }
        return t;
      });
      if (modTurnos) {
        await guardarLista(`agilk-turnos:${m}`, turnosActualizados);
      }

      // 2. Limpieza de fotos en entregas históricas
      const entregas = await leerLista<EntregaRegistro>(`agilk-entregas:${m}`);
      let modEntregas = false;
      const entregasActualizadas = entregas.map((e) => {
        const fechaTs = e.fecha ? new Date(e.fecha).getTime() : 0;
        if ((e.foto || e.fotoDatafono) && fechaTs > 0 && fechaTs < limiteTs) {
          modEntregas = true;
          if (e.foto) entregasLimpiadas++;
          if (e.fotoDatafono) entregasLimpiadas++;
          return { ...e, foto: null, fotoDatafono: null };
        }
        return e;
      });
      if (modEntregas) {
        await guardarLista(`agilk-entregas:${m}`, entregasActualizadas);
      }

      // 3. Limpieza de fotos en pedidos locales
      const pedidos = await leerLista<Pedido>(`agilk-pedidos-locales:${m}`);
      let modPedidos = false;
      const pedidosActualizados = pedidos.map((p) => {
        if ((p.foto || p.fotoDatafono) && p.salidaTs && p.salidaTs < limiteTs) {
          modPedidos = true;
          if (p.foto) pedidosLimpiados++;
          if (p.fotoDatafono) pedidosLimpiados++;
          return { ...p, foto: null, fotoDatafono: null };
        }
        return p;
      });
      if (modPedidos) {
        await guardarLista(`agilk-pedidos-locales:${m}`, pedidosActualizados);
      }
    }

    // Actualizar timestamp de última limpieza
    const config = await leerConfiguracionFotos();
    await guardarConfiguracionFotos({
      ...config,
      ultimaLimpiezaTs: Date.now(),
    });

  } catch (err) {
    console.error("Error en purgarFotografiasAntiguas:", err);
  }

  return {
    turnosLimpiados,
    entregasLimpiadas,
    pedidosLimpiados,
    totalFotosEliminadas: turnosLimpiados + entregasLimpiadas + pedidosLimpiados,
  };
}

/**
 * Purga total inmediata de todas las fotos históricas para liberar espacio
 */
export async function purgarTodasLasFotografias(): Promise<{
  turnosLimpiados: number;
  entregasLimpiadas: number;
  pedidosLimpiados: number;
  totalFotosEliminadas: number;
}> {
  let turnosLimpiados = 0;
  let entregasLimpiadas = 0;
  let pedidosLimpiados = 0;

  try {
    const mensajeros = await leerLista<string>("agilk-mensajeros");

    for (const m of mensajeros) {
      const turnos = await leerLista<TurnoRegistro>(`agilk-turnos:${m}`);
      let modTurnos = false;
      const turnosActualizados = turnos.map((t) => {
        if (t.fotoPunto) {
          modTurnos = true;
          turnosLimpiados++;
          return { ...t, fotoPunto: null };
        }
        return t;
      });
      if (modTurnos) {
        await guardarLista(`agilk-turnos:${m}`, turnosActualizados);
      }

      const entregas = await leerLista<EntregaRegistro>(`agilk-entregas:${m}`);
      let modEntregas = false;
      const entregasActualizadas = entregas.map((e) => {
        if (e.foto || e.fotoDatafono) {
          modEntregas = true;
          if (e.foto) entregasLimpiadas++;
          if (e.fotoDatafono) entregasLimpiadas++;
          return { ...e, foto: null, fotoDatafono: null };
        }
        return e;
      });
      if (modEntregas) {
        await guardarLista(`agilk-entregas:${m}`, entregasActualizadas);
      }

      const pedidos = await leerLista<Pedido>(`agilk-pedidos-locales:${m}`);
      let modPedidos = false;
      const pedidosActualizados = pedidos.map((p) => {
        if (p.foto || p.fotoDatafono) {
          modPedidos = true;
          if (p.foto) pedidosLimpiados++;
          if (p.fotoDatafono) pedidosLimpiados++;
          return { ...p, foto: null, fotoDatafono: null };
        }
        return p;
      });
      if (modPedidos) {
        await guardarLista(`agilk-pedidos-locales:${m}`, pedidosActualizados);
      }
    }

    const config = await leerConfiguracionFotos();
    await guardarConfiguracionFotos({
      ...config,
      ultimaLimpiezaTs: Date.now(),
    });
  } catch (err) {
    console.error("Error en purgarTodasLasFotografias:", err);
  }

  return {
    turnosLimpiados,
    entregasLimpiadas,
    pedidosLimpiados,
    totalFotosEliminadas: turnosLimpiados + entregasLimpiadas + pedidosLimpiados,
  };
}

/**
 * Obtener estadísticas de uso de almacenamiento de fotos
 */
export async function obtenerEstadisticasAlmacenamientoFotos(): Promise<{
  totalFotos: number;
  fotosTurnos: number;
  fotosEntregas: number;
  fotosPedidos: number;
  tamanoAproxKb: number;
}> {
  let fotosTurnos = 0;
  let fotosEntregas = 0;
  let fotosPedidos = 0;
  let totalCaracteres = 0;

  try {
    const mensajeros = await leerLista<string>("agilk-mensajeros");

    for (const m of mensajeros) {
      const turnos = await leerLista<TurnoRegistro>(`agilk-turnos:${m}`);
      for (const t of turnos) {
        if (t.fotoPunto) {
          fotosTurnos++;
          totalCaracteres += t.fotoPunto.length;
        }
      }

      const entregas = await leerLista<EntregaRegistro>(`agilk-entregas:${m}`);
      for (const e of entregas) {
        if (e.foto) {
          fotosEntregas++;
          totalCaracteres += e.foto.length;
        }
        if (e.fotoDatafono) {
          fotosEntregas++;
          totalCaracteres += e.fotoDatafono.length;
        }
      }

      const pedidos = await leerLista<Pedido>(`agilk-pedidos-locales:${m}`);
      for (const p of pedidos) {
        if (p.foto) {
          fotosPedidos++;
          totalCaracteres += p.foto.length;
        }
        if (p.fotoDatafono) {
          fotosPedidos++;
          totalCaracteres += p.fotoDatafono.length;
        }
      }
    }
  } catch (err) {
    console.error("Error al calcular estadísticas de fotos:", err);
  }

  const totalFotos = fotosTurnos + fotosEntregas + fotosPedidos;
  const tamanoAproxKb = Math.round(totalCaracteres / 1024);

  return {
    totalFotos,
    fotosTurnos,
    fotosEntregas,
    fotosPedidos,
    tamanoAproxKb,
  };
}


// Obtener datos consolidados para el dashboard y gráficos de Recharts
export async function obtenerDatosDashboard(): Promise<DashboardMetricsData> {
  const [usuarios, clientesObj] = await Promise.all([
    leerLista<string>("agilk-mensajeros"),
    leerClientes(),
  ]);

  const entregasTotales: { entrega: EntregaRegistro; usuario: string }[] = [];
  const horasPorMensajero: HorasMensajeroChartData[] = [];
  const turnosTotales: { turno: TurnoRegistro; usuario: string }[] = [];
  const todosTurnos: RawTurnoItem[] = [];
  const todasEntregas: RawEntregaItem[] = [];
  const listaMensajeros: MensajeroInfo[] = [];

  let totalMonto = 0;
  let totalMinutosEntregas = 0;

  for (const u of usuarios) {
    const [perfil, turnos, entregas] = await Promise.all([
      leerPerfil(u),
      leerLista<TurnoRegistro>(`agilk-turnos:${u}`),
      leerLista<EntregaRegistro>(`agilk-entregas:${u}`),
    ]);

    let horasU = 0;
    let montoU = 0;

    const nombreCompleto = perfil?.nombres
      ? `${perfil.nombres} ${perfil.apellidos ? perfil.apellidos.charAt(0) + "." : ""}`.trim()
      : `@${u}`;

    listaMensajeros.push({
      usuario: u,
      nombre: nombreCompleto,
    });

    for (const t of turnos) {
      const min = t.duracionMin || 0;
      const h = min / 60;
      horasU += h;
      const tarifa = clientesObj[t.cliente]?.tarifaHora || 0;
      const montoTurno = h * tarifa;
      montoU += montoTurno;
      turnosTotales.push({ turno: t, usuario: u });
      todosTurnos.push({
        usuario: u,
        cliente: t.cliente || "Sin cliente",
        inicio: t.inicio,
        fin: t.fin,
        duracionMin: min,
        tarifa,
        monto: Math.round(montoTurno),
        fechaIso: t.inicio ? new Date(t.inicio).toISOString() : new Date().toISOString(),
      });
    }

    totalMonto += montoU;

    for (let idx = 0; idx < entregas.length; idx++) {
      const e = entregas[idx];
      entregasTotales.push({ entrega: e, usuario: u });
      totalMinutosEntregas += e.duracionMin || 0;
      todasEntregas.push({
        id: `${u}-${e.fecha || ''}-${idx}`,
        usuario: u,
        nombreMensajero: nombreCompleto,
        cliente: e.cliente || "Sin cliente",
        destino: e.destino || "",
        metodoPago: e.metodoPago || "efectivo",
        duracionMin: e.duracionMin || 0,
        fechaIso: e.fecha || new Date().toISOString(),
      });
    }

    const totalMinU = entregas.reduce((acc, cur) => acc + (cur.duracionMin || 0), 0);
    const promMinU = entregas.length > 0 ? Math.round(totalMinU / entregas.length) : 0;
    const entregasPorHora = horasU > 0 ? Number((entregas.length / horasU).toFixed(2)) : 0;
    const scoreBase = entregasPorHora > 0 ? Math.min(100, Math.round(entregasPorHora * 30 + (promMinU > 0 && promMinU < 45 ? (45 - promMinU) : 10))) : 0;

    horasPorMensajero.push({
      usuario: u,
      nombre: nombreCompleto,
      horas: Number(horasU.toFixed(1)),
      entregas: entregas.length,
      monto: Math.round(montoU),
      promedioMinPorEntrega: promMinU,
      entregasPorHora,
      rendimientoScore: scoreBase,
    });
  }

  // Clientes list
  const listaClientes: ClienteInfo[] = Object.entries(clientesObj || {}).map(([cNombre, cData]) => ({
    nombre: cNombre,
    tarifa: cData.tarifaHora || 0,
  }));

  // Agrupar horas por cliente
  const horasClientesMap: Record<string, number> = {};
  for (const cNombre of Object.keys(clientesObj || {})) {
    horasClientesMap[cNombre] = 0;
  }
  for (const item of turnosTotales) {
    const cNom = item.turno.cliente;
    if (cNom) {
      horasClientesMap[cNom] = (horasClientesMap[cNom] || 0) + ((item.turno.duracionMin || 0) / 60);
    }
  }

  const horasPorCliente: HorasClienteChartData[] = Object.entries(horasClientesMap)
    .map(([cliente, h]) => {
      const tarifa = clientesObj[cliente]?.tarifaHora || 0;
      return {
        cliente,
        horas: Number(h.toFixed(1)),
        tarifa,
        monto: Math.round(h * tarifa),
      };
    })
    .sort((a, b) => b.horas - a.horas);

  // Agrupar entregas por día (hasta 30 días para filtros de 7, 14 y 30 días)
  const mapDias: Record<string, { entregas: number; totalMin: number; efectivo: number; datafono: number; transferencia: number }> = {};
  const hoy = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(hoy);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    mapDias[key] = { entregas: 0, totalMin: 0, efectivo: 0, datafono: 0, transferencia: 0 };
  }

  for (const item of entregasTotales) {
    const fechaIso = item.entrega.fecha ? item.entrega.fecha.slice(0, 10) : "";
    if (fechaIso) {
      if (!mapDias[fechaIso]) {
        mapDias[fechaIso] = { entregas: 0, totalMin: 0, efectivo: 0, datafono: 0, transferencia: 0 };
      }
      mapDias[fechaIso].entregas += 1;
      mapDias[fechaIso].totalMin += item.entrega.duracionMin || 0;
      const metodo = (item.entrega.metodoPago || "").toLowerCase();
      if (metodo.includes("efectivo")) mapDias[fechaIso].efectivo += 1;
      else if (metodo.includes("datafono")) mapDias[fechaIso].datafono += 1;
      else if (metodo.includes("transferencia")) mapDias[fechaIso].transferencia += 1;
      else mapDias[fechaIso].efectivo += 1;
    }
  }

  const diasSemanaNombres = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const mesesNombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

  const entregasPorDia: EntregaDiaChartData[] = Object.entries(mapDias)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, d]) => {
      const parts = fecha.split("-");
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const dateObj = new Date(year, month, day);
      const diaSem = diasSemanaNombres[dateObj.getDay()] || "";
      const diaNum = dateObj.getDate();
      const mesNom = mesesNombres[dateObj.getMonth()] || "";
      return {
        fecha,
        label: `${diaSem} ${diaNum} ${mesNom}`,
        diaSemana: diaSem,
        entregas: d.entregas,
        duracionPromedio: d.entregas > 0 ? Math.round(d.totalMin / d.entregas) : 0,
        pedidosTotales: d.entregas,
        efectivoCount: d.efectivo,
        datafonoCount: d.datafono,
        transferenciaCount: d.transferencia,
      };
    });

  const totalHoras = horasPorMensajero.reduce((acc, cur) => acc + cur.horas, 0);
  const totalEntregas = entregasTotales.length;
  const promedioEntregasPorMensajero = usuarios.length > 0 ? Number((totalEntregas / usuarios.length).toFixed(1)) : 0;
  const promedioHorasPorMensajero = usuarios.length > 0 ? Number((totalHoras / usuarios.length).toFixed(1)) : 0;
  const promedioEntregasPorHoraGeneral = totalHoras > 0 ? Number((totalEntregas / totalHoras).toFixed(2)) : 0;

  return {
    totalEntregas,
    totalHoras: Number(totalHoras.toFixed(1)),
    totalMonto: Math.round(totalMonto),
    totalMensajeros: usuarios.length,
    totalClientes: Object.keys(clientesObj || {}).length,
    promedioMinPorEntrega: entregasTotales.length > 0 ? Math.round(totalMinutosEntregas / entregasTotales.length) : 0,
    entregasPorDia,
    horasPorMensajero: horasPorMensajero.sort((a, b) => b.horas - a.horas),
    horasPorCliente,
    todosTurnos,
    todasEntregas,
    listaMensajeros,
    listaClientes,
    promedioEntregasPorMensajero,
    promedioHorasPorMensajero,
    promedioEntregasPorHoraGeneral,
  };
}

// ============================================================================
// SISTEMA DE NOTIFICACIONES Y ALERTAS DE LÍMITES DE HORAS
// ============================================================================

export const CONFIG_NOTIFICACIONES_DEFAULT: ConfiguracionNotificaciones = {
  limiteHorasDiario: 8,
  alertaSonora: true,
  notificarEntregas: true,
  notificarLimitesHoras: true,
};

// Reproducir sonido sutil de notificación usando Web Audio API sin librerías externas
export function reproducirSonidoNotificacion(): void {
  try {
    if (typeof window === "undefined") return;
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.setValueAtTime(880, now + 0.1); // A5

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  } catch {
    // Silenciar si el navegador bloquea la reproducción previa a interacción
  }
}

export async function leerConfiguracionNotificaciones(): Promise<ConfiguracionNotificaciones> {
  const guardada = await leerObjeto<Partial<ConfiguracionNotificaciones>>("agilk-config-notificaciones");
  return {
    ...CONFIG_NOTIFICACIONES_DEFAULT,
    ...guardada,
  };
}

export async function guardarConfiguracionNotificaciones(
  config: ConfiguracionNotificaciones
): Promise<boolean> {
  return guardarObjeto("agilk-config-notificaciones", config);
}

export async function leerNotificaciones(): Promise<NotificacionItem[]> {
  const lista = await leerLista<NotificacionItem>("agilk-notificaciones");
  return lista.sort((a, b) => new Date(b.fechaIso).getTime() - new Date(a.fechaIso).getTime());
}

export async function guardarNotificaciones(notificaciones: NotificacionItem[]): Promise<boolean> {
  const maximo = 120;
  const recortadas = notificaciones.slice(0, maximo);
  return guardarLista("agilk-notificaciones", recortadas);
}

export async function agregarNotificacion(
  notif: Omit<NotificacionItem, "id" | "fechaIso" | "leida"> & { id?: string; fechaIso?: string }
): Promise<NotificacionItem> {
  const lista = await leerNotificaciones();
  const nueva: NotificacionItem = {
    id: notif.id || `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    fechaIso: notif.fechaIso || new Date().toISOString(),
    leida: false,
    ...notif,
  };

  const sinDuplicados = lista.filter((n) => n.id !== nueva.id);
  const actualizada = [nueva, ...sinDuplicados];
  await guardarNotificaciones(actualizada);
  return nueva;
}

export async function marcarNotificacionLeida(id: string): Promise<boolean> {
  const lista = await leerNotificaciones();
  const actualizada = lista.map((n) => (n.id === id ? { ...n, leida: true } : n));
  return guardarNotificaciones(actualizada);
}

export async function marcarTodasNotificacionesLeidas(): Promise<boolean> {
  const lista = await leerNotificaciones();
  const actualizada = lista.map((n) => ({ ...n, leida: true }));
  return guardarNotificaciones(actualizada);
}

export async function eliminarNotificacion(id: string): Promise<boolean> {
  const lista = await leerNotificaciones();
  const actualizada = lista.filter((n) => n.id !== id);
  return guardarNotificaciones(actualizada);
}

export async function limpiarNotificaciones(): Promise<boolean> {
  return guardarNotificaciones([]);
}

export async function crearNotificacionEntrega(
  usuario: string,
  registro: EntregaRegistro
): Promise<NotificacionItem | null> {
  const config = await leerConfiguracionNotificaciones();
  if (!config.notificarEntregas) return null;

  const perfil = await leerPerfil(usuario);
  const nombreCompleto = perfil?.nombres
    ? `${perfil.nombres} ${perfil.apellidos ? perfil.apellidos.charAt(0) + "." : ""}`.trim()
    : `@${usuario}`;

  const clienteNombre = registro.cliente || "Cliente";
  const destino = registro.destino || "Destino";
  const min = registro.duracionMin || 0;
  const metodoPago = registro.metodoPago || "efectivo";

  const nueva = await agregarNotificacion({
    tipo: "entrega_completada",
    titulo: `Entrega completada: ${nombreCompleto}`,
    mensaje: `${nombreCompleto} completó entrega en ${destino} para ${clienteNombre} (${min} min, ${metodoPago})`,
    usuario,
    nombreMensajero: nombreCompleto,
    cliente: clienteNombre,
    destino,
    metodoPago,
    duracionMin: min,
    prioridad: "info",
  });

  if (config.alertaSonora) {
    reproducirSonidoNotificacion();
  }

  return nueva;
}

export async function verificarYNotificarLimitesHoras(
  limiteHorasParam?: number
): Promise<NotificacionItem[]> {
  const config = await leerConfiguracionNotificaciones();
  if (!config.notificarLimitesHoras) return [];

  const limiteHoras =
    typeof limiteHorasParam === "number" && limiteHorasParam > 0
      ? limiteHorasParam
      : config.limiteHorasDiario || 8;

  const [usuarios, notificacionesExistentes] = await Promise.all([
    leerLista<string>("agilk-mensajeros"),
    leerNotificaciones(),
  ]);

  const nuevasNotificaciones: NotificacionItem[] = [];
  const hoyStr = new Date().toISOString().slice(0, 10);

  for (const u of usuarios) {
    const [perfil, turnos] = await Promise.all([
      leerPerfil(u),
      leerLista<TurnoRegistro>(`agilk-turnos:${u}`),
    ]);

    const nombreCompleto = perfil?.nombres
      ? `${perfil.nombres} ${perfil.apellidos ? perfil.apellidos.charAt(0) + "." : ""}`.trim()
      : `@${u}`;

    // Agrupar turnos por fecha YYYY-MM-DD
    const turnosPorFecha: Record<string, number> = {};
    for (const t of turnos) {
      const fecha = t.inicio ? new Date(t.inicio).toISOString().slice(0, 10) : hoyStr;
      turnosPorFecha[fecha] = (turnosPorFecha[fecha] || 0) + (t.duracionMin || 0);
    }

    // Verificar fechas donde superó el límite (al menos fecha de hoy o más reciente)
    for (const [fecha, totalMin] of Object.entries(turnosPorFecha)) {
      const horas = totalMin / 60;
      if (horas >= limiteHoras) {
        // ID determinístico por fecha y entero de horas para evitar spam
        const idAlerta = `limite_horas_${u}_${fecha}_${Math.floor(horas)}`;
        const yaExiste = notificacionesExistentes.some((n) => n.id === idAlerta);

        if (!yaExiste) {
          const esUrgente = horas >= limiteHoras + 1.5;
          const esHoy = fecha === hoyStr;
          const fechaTexto = esHoy ? "hoy" : `el ${fecha}`;

          const nuevaNotif: NotificacionItem = {
            id: idAlerta,
            tipo: "limite_horas",
            titulo: `Límite de jornada alcanzado: ${nombreCompleto}`,
            mensaje: `${nombreCompleto} ha acumulado ${horas.toFixed(1)}h de turno ${fechaTexto} (Límite predefinido: ${limiteHoras}h). Se recomienda coordinar relevo o pausar la asignación de pedidos.`,
            usuario: u,
            nombreMensajero: nombreCompleto,
            horasTrabajadas: Number(horas.toFixed(1)),
            limiteHoras,
            fechaIso: new Date().toISOString(),
            leida: false,
            prioridad: esUrgente ? "urgente" : "alerta",
          };
          nuevasNotificaciones.push(nuevaNotif);
        }
      }
    }
  }

  if (nuevasNotificaciones.length > 0) {
    const listaActual = await leerNotificaciones();
    const combinada = [...nuevasNotificaciones, ...listaActual];
    await guardarNotificaciones(combinada);
    if (config.alertaSonora) {
      reproducirSonidoNotificacion();
    }
  }

  return nuevasNotificaciones;
}

export async function crearNotificacionPrueba(
  tipo: "entrega_completada" | "limite_horas"
): Promise<NotificacionItem> {
  const config = await leerConfiguracionNotificaciones();
  const ts = Date.now();

  let nueva: NotificacionItem;

  if (tipo === "entrega_completada") {
    nueva = {
      id: `notif_demo_entrega_${ts}`,
      tipo: "entrega_completada",
      titulo: "Nueva entrega: Carlos Mendoza",
      mensaje: "Carlos Mendoza completó entrega en Calle 116 # 7-15 para Farmacias San Jorge (18 min, Efectivo)",
      usuario: "carlos",
      nombreMensajero: "Carlos Mendoza",
      cliente: "Farmacias San Jorge",
      destino: "Calle 116 # 7-15",
      duracionMin: 18,
      metodoPago: "efectivo",
      fechaIso: new Date(ts).toISOString(),
      leida: false,
      prioridad: "info",
    };
  } else {
    nueva = {
      id: `notif_demo_limite_${ts}`,
      tipo: "limite_horas",
      titulo: `Alerta: Límite de ${config.limiteHorasDiario}h alcanzado`,
      mensaje: `Mateo Suárez ha alcanzado ${(config.limiteHorasDiario + 0.2).toFixed(1)} horas trabajadas hoy. Ha alcanzado el límite predefinido (${config.limiteHorasDiario}h).`,
      usuario: "mateo",
      nombreMensajero: "Mateo Suárez",
      horasTrabajadas: Number((config.limiteHorasDiario + 0.2).toFixed(1)),
      limiteHoras: config.limiteHorasDiario,
      fechaIso: new Date(ts).toISOString(),
      leida: false,
      prioridad: "alerta",
    };
  }

  const notificaciones = await leerNotificaciones();
  await guardarNotificaciones([nueva, ...notificaciones]);

  if (config.alertaSonora) {
    reproducirSonidoNotificacion();
  }

  return nueva;
}

