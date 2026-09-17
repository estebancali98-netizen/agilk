import React, { useState, useEffect } from "react";
import {
  Shield,
  UserPlus,
  CheckCircle2,
  X,
  Bike,
  Building2,
  Store,
  Lock,
  ArrowRight,
  Sparkles,
  Info,
  BadgeCheck,
} from "lucide-react";
import { UserRole } from "../types";
import {
  Logo,
  TOKENS,
  shellStyle,
  phoneStyle,
  inputStyle,
  primaryBtn,
  primaryBtnSm,
  cardStyle,
  CopyrightFooter,
  AUTOR_INFO,
} from "./Common";
import {
  leerObjeto,
  guardarObjeto,
  hashSimple,
  registrarMensajero,
  crearCuentaAdmin,
  leerClientes,
} from "../services/storage";

interface LoginViewProps {
  onSuccess: (usuario: string, rol: UserRole) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  // Selector de módulo / rol en la pantalla principal
  const [rolTab, setRolTab] = useState<UserRole>("cliente");

  const [usuarioInput, setUsuarioInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [errorLogin, setErrorLogin] = useState("");
  const [cargando, setCargando] = useState(false);

  // Lista de comercios/clientes disponibles para selección directa
  const [comerciosDisponibles, setComerciosDisponibles] = useState<string[]>([]);
  const [comercioSeleccionado, setComercioSeleccionado] = useState<string>("Restaurante La Casona");

  // Modal / Sección para Crear Administrador
  const [mostrarCrearAdmin, setMostrarCrearAdmin] = useState(false);
  const [adminCodigoSeguridad, setAdminCodigoSeguridad] = useState("");
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [adminPassConfirm, setAdminPassConfirm] = useState("");
  const [errorCrearAdmin, setErrorCrearAdmin] = useState("");
  const [guardandoAdmin, setGuardandoAdmin] = useState(false);
  const [exitoCrearAdmin, setExitoCrearAdmin] = useState("");

  // Modal de Aviso Legal de Autoría
  const [mostrarLegal, setMostrarLegal] = useState(false);

  useEffect(() => {
    leerClientes().then((clis) => {
      const keys = Object.keys(clis || {});
      if (keys.length > 0) {
        setComerciosDisponibles(keys);
        setComercioSeleccionado(keys[0]);
      } else {
        const porDefecto = ["Restaurante La Casona", "Farmacias San Jorge", "Boutique Bella Moda"];
        setComerciosDisponibles(porDefecto);
        setComercioSeleccionado(porDefecto[0]);
      }
    });
  }, []);

  async function handleCrearAdmin() {
    setErrorCrearAdmin("");
    setExitoCrearAdmin("");

    const codigoAutorizacion = adminCodigoSeguridad.trim();
    if (codigoAutorizacion !== "657584") {
      setErrorCrearAdmin("Código de autorización incorrecto. Debes ingresar el código 657584.");
      return;
    }

    const u = adminUser.trim().toLowerCase();
    if (!u) {
      setErrorCrearAdmin("Ingresa un nombre de usuario para el administrador");
      return;
    }
    if (!adminPass || adminPass.length < 4) {
      setErrorCrearAdmin("La contraseña debe tener mínimo 4 caracteres");
      return;
    }
    if (adminPass !== adminPassConfirm) {
      setErrorCrearAdmin("Las contraseñas no coinciden");
      return;
    }

    setGuardandoAdmin(true);
    const res = await crearCuentaAdmin(u, adminPass);
    setGuardandoAdmin(false);

    if (!res.success) {
      setErrorCrearAdmin(res.error || "No se pudo crear la cuenta de administrador");
      return;
    }

    setExitoCrearAdmin(`¡Administrador "@${u}" creado con éxito! Iniciando sesión...`);
    setTimeout(() => {
      onSuccess(u, "admin");
    }, 1200);
  }

  // Acceso directo con selección de comercio
  function entrarComoComercioDirecto(nombreComercio: string) {
    if (!nombreComercio) return;
    setCargando(true);
    setErrorLogin("");
    setTimeout(() => {
      onSuccess(nombreComercio, "cliente");
    }, 300);
  }

  async function entrar(customUser?: string, customPass?: string) {
    const rawUser = (customUser !== undefined ? customUser : usuarioInput).trim();
    const userToTry = rawUser.toLowerCase();
    const passToTry = (customPass !== undefined ? customPass : passwordInput).trim();

    if (!userToTry || !passToTry) {
      setErrorLogin("Completa usuario y contraseña");
      return;
    }

    setCargando(true);
    setErrorLogin("");

    try {
      // Credencial maestra universal garantizada que SIEMPRE funciona para admin
      const esMasterAdmin = (userToTry === "admin" || userToTry === "administrador") && passToTry === "admin123";

      if (esMasterAdmin) {
        const cuentas = await leerObjeto<Record<string, { hash: string; rol: UserRole } | string>>("agilk-cuentas");
        cuentas["admin"] = { hash: hashSimple("admin123"), rol: "admin" };
        cuentas["administrador"] = { hash: hashSimple("admin123"), rol: "admin" };
        await guardarObjeto("agilk-cuentas", cuentas);

        onSuccess("admin", "admin");
        return;
      }

      // Si se encuentra en la pestaña de comercio y coincide con algún comercio registrado
      const clientesRegistrados = await leerClientes();
      const matchClienteNombre = Object.keys(clientesRegistrados || {}).find(
        (c) => c.toLowerCase() === userToTry || c.toLowerCase().includes(userToTry)
      );

      if (rolTab === "cliente" && matchClienteNombre && (passToTry === "123456" || passToTry.length >= 4)) {
        onSuccess(matchClienteNombre, "cliente");
        return;
      }

      const cuentas = await leerObjeto<Record<string, { hash: string; rol: UserRole } | string>>("agilk-cuentas");
      const hash = hashSimple(passToTry);

      // Búsqueda insensible a mayúsculas/minúsculas
      let userKeyEncontrada = Object.keys(cuentas).find((k) => k.toLowerCase() === userToTry) || rawUser;
      let existente = cuentas[userKeyEncontrada] || cuentas[userToTry];

      let cuentaObj: { hash: string; rol: UserRole } | null = null;
      if (typeof existente === "string") {
        let rolDerivado: UserRole = "mensajero";
        if (userToTry === "admin" || userToTry === "administrador") rolDerivado = "admin";
        if (userToTry.includes("cliente")) rolDerivado = "cliente";

        cuentaObj = {
          hash: existente,
          rol: rolDerivado,
        };
        cuentas[userKeyEncontrada] = cuentaObj;
        await guardarObjeto("agilk-cuentas", cuentas);
      } else if (existente) {
        cuentaObj = existente;
      }

      // Si no existe pero es una cuenta demo conocida de comercio
      if (!cuentaObj && userToTry.startsWith("cliente_") && passToTry === "123456") {
        const nombreBonito =
          userToTry === "cliente_casona"
            ? "Restaurante La Casona"
            : userToTry === "cliente_sanjorge"
            ? "Farmacias San Jorge"
            : userToTry === "cliente_bellamoda"
            ? "Boutique Bella Moda"
            : userToTry.replace("cliente_", "").toUpperCase();

        cuentaObj = { hash, rol: "cliente" };
        cuentas[userToTry] = cuentaObj;
        await guardarObjeto("agilk-cuentas", cuentas);
        onSuccess(nombreBonito, "cliente");
        return;
      }

      if (!cuentaObj) {
        if (userToTry === "admin" || userToTry === "administrador") {
          // Registro automático de admin en primer uso
          const nuevaCuenta = { hash, rol: "admin" as UserRole };
          cuentas["admin"] = nuevaCuenta;
          await guardarObjeto("agilk-cuentas", cuentas);
          onSuccess("admin", "admin");
          return;
        } else {
          setErrorLogin("Ese usuario no existe. Selecciona tu rol correspondiente o contacta a soporte.");
          setCargando(false);
          return;
        }
      } else if (cuentaObj.hash !== hash) {
        setErrorLogin("Contraseña incorrecta.");
        setCargando(false);
        return;
      }

      const rolAsignado = cuentaObj.rol || (userToTry === "admin" || userToTry === "administrador" ? "admin" : "mensajero");
      if (rolAsignado === "mensajero") {
        await registrarMensajero(userKeyEncontrada);
      }

      // Si el rol es cliente y el nombre es una clave interna, buscar si tiene un nombre comercial asociado
      let nombreFinal = userKeyEncontrada;
      if (rolAsignado === "cliente") {
        if (userKeyEncontrada === "cliente_casona") nombreFinal = "Restaurante La Casona";
        else if (userKeyEncontrada === "cliente_sanjorge") nombreFinal = "Farmacias San Jorge";
        else if (userKeyEncontrada === "cliente_bellamoda") nombreFinal = "Boutique Bella Moda";
      }

      onSuccess(nombreFinal, rolAsignado);
    } catch (err) {
      console.error(err);
      setErrorLogin("Ocurrió un error al verificar tus credenciales.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={shellStyle} id="login-screen" className="w-full min-h-screen bg-[#F1F5F9] px-3 py-6 font-['Inter'] flex flex-col items-center">
      <div
        style={{
          ...phoneStyle,
          width: "100%",
          maxWidth: 460,
          margin: "0 auto",
          justifyContent: "flex-start",
          alignItems: "center",
          gap: 16,
          padding: "28px 24px",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.04)",
        }}
        id="login-card"
      >
        <Logo size={42} />

        <div className="text-center" style={{ width: "100%" }}>
          <h1
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 20,
              color: TOKENS.blueDeep,
              margin: 0,
            }}
          >
            Ágil-K Logística Express
          </h1>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              color: TOKENS.muted,
              fontSize: 12.5,
              marginTop: 4,
            }}
          >
            Plataforma Integral de Despacho y Domicilios
          </div>
        </div>

        {/* ======================================================== */}
        {/* SELECTOR DE MÓDULO PRINCIPAL EN EL LOGIN                */}
        {/* ======================================================== */}
        <div
          id="login-role-selector"
          style={{
            display: "flex",
            width: "100%",
            background: "#F1F5F9",
            padding: 4,
            borderRadius: 12,
            gap: 4,
            border: `1px solid ${TOKENS.line}`,
          }}
        >
          <button
            id="tab-login-cliente"
            type="button"
            onClick={() => {
              setRolTab("cliente");
              setErrorLogin("");
            }}
            style={{
              flex: 1.2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: "10px 6px",
              borderRadius: 8,
              border: "none",
              background: rolTab === "cliente" ? TOKENS.blue : "transparent",
              color: rolTab === "cliente" ? "#fff" : TOKENS.ink,
              fontWeight: 700,
              fontSize: 12,
              fontFamily: "'Inter', sans-serif",
              cursor: "pointer",
              boxShadow: rolTab === "cliente" ? "0 2px 6px rgba(18, 62, 143, 0.25)" : "none",
              transition: "all 0.15s ease",
            }}
          >
            <Store size={15} />
            <span>Comercio / Cliente</span>
          </button>

          <button
            id="tab-login-mensajero"
            type="button"
            onClick={() => {
              setRolTab("mensajero");
              setErrorLogin("");
            }}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: "10px 6px",
              borderRadius: 8,
              border: "none",
              background: rolTab === "mensajero" ? TOKENS.blue : "transparent",
              color: rolTab === "mensajero" ? "#fff" : TOKENS.ink,
              fontWeight: 700,
              fontSize: 12,
              fontFamily: "'Inter', sans-serif",
              cursor: "pointer",
              boxShadow: rolTab === "mensajero" ? "0 2px 6px rgba(18, 62, 143, 0.25)" : "none",
              transition: "all 0.15s ease",
            }}
          >
            <Bike size={15} />
            <span>Mensajero</span>
          </button>

          <button
            id="tab-login-admin"
            type="button"
            onClick={() => {
              setRolTab("admin");
              setErrorLogin("");
            }}
            style={{
              flex: 0.9,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: "10px 6px",
              borderRadius: 8,
              border: "none",
              background: rolTab === "admin" ? TOKENS.blue : "transparent",
              color: rolTab === "admin" ? "#fff" : TOKENS.ink,
              fontWeight: 700,
              fontSize: 12,
              fontFamily: "'Inter', sans-serif",
              cursor: "pointer",
              boxShadow: rolTab === "admin" ? "0 2px 6px rgba(18, 62, 143, 0.25)" : "none",
              transition: "all 0.15s ease",
            }}
          >
            <Shield size={14} />
            <span>Admin</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* BANNER INFORMATIVO SEGÚN EL MÓDULO SELECCIONADO         */}
        {/* ======================================================== */}
        {rolTab === "cliente" && (
          <div
            id="banner-modulo-cliente"
            style={{
              width: "100%",
              background: "#EFF6FF",
              border: "1px solid #BFDBFE",
              borderRadius: 10,
              padding: "10px 12px",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <Building2 size={20} color={TOKENS.blue} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: TOKENS.blueDeep }}>
                Módulo para Comercios y Clientes
              </div>
              <div style={{ fontSize: 11.5, color: "#1E40AF", lineHeight: 1.35, marginTop: 2 }}>
                Despacha tus domicilios en tiempo real, verifica el mensajero asignado a tu sede y descarga tu cuadre de ventas.
              </div>
            </div>
          </div>
        )}

        {rolTab === "mensajero" && (
          <div
            id="banner-modulo-mensajero"
            style={{
              width: "100%",
              background: "#F0FDF4",
              border: "1px solid #BBF7D0",
              borderRadius: 10,
              padding: "10px 12px",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <Bike size={20} color="#16A34A" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#166534" }}>
                Módulo para Mensajeros en Ruta
              </div>
              <div style={{ fontSize: 11.5, color: "#15803D", lineHeight: 1.35, marginTop: 2 }}>
                Inicia turno en sede, sube foto del punto de partida, gestiona comprobantes de datáfono y reporta novedades.
              </div>
            </div>
          </div>
        )}

        {rolTab === "admin" && (
          <div
            id="banner-modulo-admin"
            style={{
              width: "100%",
              background: "#F8FAFC",
              border: "1px solid #CBD5E1",
              borderRadius: 10,
              padding: "10px 12px",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <Shield size={20} color="#475569" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#1E293B" }}>
                Panel Central de Administración
              </div>
              <div style={{ fontSize: 11.5, color: "#64748B", lineHeight: 1.35, marginTop: 2 }}>
                Monitoreo en vivo por GPS, configuración de tarifas por hora, cuadrantes y reportes oficiales.
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* OPCIÓN ESPECIAL COMERCIO: ACCESO RÁPIDO DIRECTO         */}
        {/* ======================================================== */}
        {rolTab === "cliente" && (
          <div
            id="seccion-acceso-directo-comercio"
            style={{
              width: "100%",
              background: "#fff",
              border: "1.5px solid #DBEAFE",
              borderRadius: 12,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              boxShadow: "0 4px 12px rgba(18, 62, 143, 0.06)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: TOKENS.blueDeep, display: "flex", alignItems: "center", gap: 6 }}>
                <Store size={14} color={TOKENS.blue} />
                Ingreso Rápido por Comercio:
              </span>
              <span style={{ fontSize: 10.5, fontWeight: 700, background: "#DBEAFE", color: TOKENS.blue, padding: "2px 7px", borderRadius: 10 }}>
                1-Click
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <select
                id="select-comercio-directo"
                value={comercioSeleccionado}
                onChange={(e) => setComercioSeleccionado(e.target.value)}
                style={{
                  ...inputStyle,
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  color: TOKENS.ink,
                  background: "#FAFAFA",
                }}
              >
                {comerciosDisponibles.map((c) => (
                  <option key={c} value={c}>
                    🏢 {c}
                  </option>
                ))}
              </select>

              <button
                id="btn-entrar-comercio-directo"
                type="button"
                onClick={() => entrarComoComercioDirecto(comercioSeleccionado)}
                disabled={cargando}
                style={{
                  ...primaryBtn,
                  justifyContent: "center",
                  padding: "11px",
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <span>Entrar al Portal de {comercioSeleccionado || "Comercio"}</span>
                <ArrowRight size={15} />
              </button>
            </div>

            {/* Accesos rápidos de prueba sugeridos */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              <span style={{ fontSize: 10.5, color: TOKENS.muted, width: "100%" }}>Comercios destacados:</span>
              {comerciosDisponibles.slice(0, 3).map((c) => (
                <button
                  key={c}
                  type="button"
                  id={`btn-quick-comercio-${c.replace(/\s+/g, "-").toLowerCase()}`}
                  onClick={() => {
                    setComercioSeleccionado(c);
                    entrarComoComercioDirecto(c);
                  }}
                  style={{
                    border: `1px solid ${TOKENS.line}`,
                    background: "#F8FAFC",
                    padding: "4px 8px",
                    borderRadius: 6,
                    fontSize: 11,
                    color: TOKENS.ink,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Building2 size={11} color={TOKENS.blue} />
                  <span>{c}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Separador cuando está en módulo cliente */}
        {rolTab === "cliente" && (
          <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, margin: "2px 0" }}>
            <div style={{ flex: 1, height: 1, background: TOKENS.line }} />
            <span style={{ fontSize: 11, color: TOKENS.muted, fontWeight: 600 }}>
              o con usuario y contraseña
            </span>
            <div style={{ flex: 1, height: 1, background: TOKENS.line }} />
          </div>
        )}

        {/* ======================================================== */}
        {/* FORMULARIO DE INGRESO CON USUARIO Y CONTRASEÑA           */}
        {/* ======================================================== */}
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label
              htmlFor="login-username-input"
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 12,
                fontWeight: 600,
                color: TOKENS.ink,
                display: "block",
                marginBottom: 4,
              }}
            >
              {rolTab === "cliente"
                ? "Usuario o Nombre del Comercio"
                : rolTab === "admin"
                ? "Usuario de Administrador"
                : "Usuario de Mensajero"}
            </label>
            <input
              id="login-username-input"
              value={usuarioInput}
              onChange={(e) => setUsuarioInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && entrar()}
              placeholder={
                rolTab === "cliente"
                  ? "Ej. cliente_casona o Restaurante La Casona"
                  : rolTab === "admin"
                  ? "Ej. admin"
                  : "Ej. carlos"
              }
              style={inputStyle}
              autoComplete="username"
            />
          </div>

          <div>
            <label
              htmlFor="login-password-input"
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 12,
                fontWeight: 600,
                color: TOKENS.ink,
                display: "block",
                marginBottom: 4,
              }}
            >
              Contraseña
            </label>
            <input
              id="login-password-input"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && entrar()}
              placeholder="••••••••"
              type="password"
              style={inputStyle}
              autoComplete="current-password"
            />
          </div>

          {errorLogin && (
            <div
              id="login-error-message"
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 12,
                color: TOKENS.red,
                backgroundColor: TOKENS.redBg,
                padding: "8px 10px",
                borderRadius: 8,
              }}
            >
              {errorLogin}
            </div>
          )}

          <button
            id="login-submit-btn"
            onClick={() => entrar()}
            disabled={cargando}
            style={{
              ...primaryBtn,
              opacity: cargando ? 0.7 : 1,
              justifyContent: "center",
              padding: "11px",
            }}
          >
            {cargando
              ? "Iniciando sesión..."
              : rolTab === "cliente"
              ? "Entrar al Portal Comercio"
              : rolTab === "admin"
              ? "Entrar como Administrador"
              : "Entrar como Mensajero"}
          </button>

          {/* Cuentas demo pre-configuradas para pruebas inmediatas */}
          <div
            style={{
              background: "#F8FAFC",
              border: `1px dashed ${TOKENS.line}`,
              borderRadius: 8,
              padding: "8px 10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: TOKENS.muted }}>
              <Sparkles size={13} color={TOKENS.blue} />
              <span>
                {rolTab === "cliente" && "Demo: cliente_casona / 123456"}
                {rolTab === "mensajero" && "Demo: carlos / 123456"}
                {rolTab === "admin" && "Demo: admin / admin123"}
              </span>
            </div>
            <button
              type="button"
              id="btn-auto-fill-demo"
              onClick={() => {
                if (rolTab === "cliente") {
                  setUsuarioInput("cliente_casona");
                  setPasswordInput("123456");
                  entrar("cliente_casona", "123456");
                } else if (rolTab === "mensajero") {
                  setUsuarioInput("carlos");
                  setPasswordInput("123456");
                  entrar("carlos", "123456");
                } else {
                  setUsuarioInput("admin");
                  setPasswordInput("admin123");
                  entrar("admin", "admin123");
                }
              }}
              style={{
                border: "none",
                background: "transparent",
                color: TOKENS.blue,
                fontWeight: 700,
                fontSize: 11,
                cursor: "pointer",
                padding: "2px 4px",
              }}
            >
              Autocompletar y entrar →
            </button>
          </div>

          {/* Botón para crear/configurar nuevo Administrador */}
          {rolTab === "admin" && (
            <div style={{ textAlign: "center", marginTop: 4 }}>
              <button
                id="btn-abrir-crear-admin"
                type="button"
                onClick={() => {
                  setErrorCrearAdmin("");
                  setExitoCrearAdmin("");
                  setMostrarCrearAdmin(true);
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  color: TOKENS.blue,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <UserPlus size={14} />
                ¿Crear o configurar nuevo Administrador?
              </button>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* DISTINTIVO OFICIAL DE DERECHOS DE AUTOR Y TITULARIDAD     */}
        {/* ======================================================== */}
        <div
          id="badge-copyright-autor-login"
          style={{
            width: "100%",
            background: "linear-gradient(135deg, #0A192F 0%, #172554 100%)",
            color: "#fff",
            borderRadius: 12,
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            boxShadow: "0 6px 16px rgba(10, 25, 47, 0.15)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <BadgeCheck size={16} color="#60A5FA" />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.5px", color: "#93C5FD", textTransform: "uppercase" }}>
                Derechos de Autor Registrados
              </span>
            </div>
            <span style={{ fontSize: 10, background: "rgba(255, 255, 255, 0.15)", padding: "2px 6px", borderRadius: 6, color: "#E0E7FF" }}>
              Ley 23 de 1982
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#FFFFFF" }}>
              {AUTOR_INFO.nombre}
            </div>
            <div style={{ fontSize: 11.5, color: "#BFDBFE" }}>
              {AUTOR_INFO.ciudad}, {AUTOR_INFO.pais} · Desarrollador y Titular de Derechos
            </div>
          </div>

          <div
            style={{
              fontSize: 10.5,
              color: "#94A3B8",
              borderTop: "1px solid rgba(255, 255, 255, 0.1)",
              paddingTop: 6,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>Obra protegida contra robo, copia y plagio.</span>
            <button
              type="button"
              id="btn-ver-aviso-legal-login"
              onClick={() => setMostrarLegal(true)}
              style={{
                background: "transparent",
                border: "none",
                color: "#60A5FA",
                textDecoration: "underline",
                fontSize: 10.5,
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
              }}
            >
              Ver términos
            </button>
          </div>
        </div>

        {/* Modal Legal de Derechos de Autor */}
        {mostrarLegal && (
          <div
            id="modal-legal-autor-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(10, 25, 47, 0.8)",
              backdropFilter: "blur(4px)",
              zIndex: 99999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
            onClick={() => setMostrarLegal(false)}
          >
            <div
              id="modal-legal-autor-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 22,
                maxWidth: 440,
                width: "100%",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Shield size={20} color={TOKENS.blue} />
                  <strong style={{ fontSize: 15, color: TOKENS.ink }}>
                    Certificación de Autoría y Propiedad Intelectual
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setMostrarLegal(false)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: TOKENS.muted }}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  background: "#F8FAFC",
                  border: `1px solid ${TOKENS.line}`,
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 12,
                  color: TOKENS.ink,
                  lineHeight: 1.5,
                }}
              >
                <div><strong>Autor Titular:</strong> {AUTOR_INFO.nombre}</div>
                <div><strong>Ubicación:</strong> {AUTOR_INFO.ciudad}, {AUTOR_INFO.pais}</div>
                <div><strong>Año de Creación:</strong> {AUTOR_INFO.year}</div>
                <div><strong>Proyecto:</strong> Sistema de Despacho y Logística Ágil-K</div>
              </div>

              <div style={{ fontSize: 11.5, color: TOKENS.muted, lineHeight: 1.5 }}>
                {AUTOR_INFO.declaracion}
              </div>

              <div style={{ fontSize: 11, color: "#475569", background: "#EFF6FF", padding: 10, borderRadius: 8, border: "1px solid #BFDBFE" }}>
                <strong>Marco Regulatorio:</strong> Protegido por la Ley 23 de 1982 sobre Derechos de Autor de la República de Colombia, la Decisión 351 del Acuerdo de Cartagena y tratados internacionales de la OMPI.
              </div>

              <button
                type="button"
                id="btn-cerrar-modal-legal-login"
                onClick={() => setMostrarLegal(false)}
                style={{
                  ...primaryBtn,
                  justifyContent: "center",
                  padding: "10px",
                  fontSize: 12.5,
                  marginTop: 4,
                }}
              >
                Entendido y de acuerdo
              </button>
            </div>
          </div>
        )}

        {/* Modal para Crear Administrador */}
        {mostrarCrearAdmin && (
          <div
            id="modal-crear-admin-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0, 0, 0, 0.5)",
              backdropFilter: "blur(2px)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              id="modal-crear-admin-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 24,
                maxWidth: 380,
                width: "100%",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Shield size={20} color={TOKENS.blue} />
                  <strong style={{ fontSize: 16, color: TOKENS.ink }}>
                    Crear Nuevo Administrador
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setMostrarCrearAdmin(false)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: TOKENS.muted }}
                >
                  <X size={18} />
                </button>
              </div>

              {exitoCrearAdmin ? (
                <div
                  style={{
                    background: "#F0FDF4",
                    border: "1px solid #BBF7D0",
                    borderRadius: 8,
                    padding: 14,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    color: "#166534",
                    fontSize: 13,
                  }}
                >
                  <CheckCircle2 size={20} color="#16A34A" />
                  <span>{exitoCrearAdmin}</span>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCrearAdmin();
                  }}
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <div>
                    <label
                      htmlFor="admin-codigo-seguridad-input"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        color: TOKENS.ink,
                        display: "block",
                        marginBottom: 4,
                      }}
                    >
                      Código de Autorización Maestro (Obligatorio)
                    </label>
                    <input
                      id="admin-codigo-seguridad-input"
                      value={adminCodigoSeguridad}
                      onChange={(e) => setAdminCodigoSeguridad(e.target.value)}
                      placeholder="Ingresa el código: 657584"
                      type="password"
                      style={inputStyle}
                      required
                    />
                    <span style={{ fontSize: 11, color: TOKENS.muted, marginTop: 2, display: "block" }}>
                      * Código asignado: <strong>657584</strong>
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-user-input"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        color: TOKENS.ink,
                        display: "block",
                        marginBottom: 4,
                      }}
                    >
                      Nombre de Usuario
                    </label>
                    <input
                      id="admin-new-user-input"
                      value={adminUser}
                      onChange={(e) => setAdminUser(e.target.value)}
                      placeholder="Ej. miadmin"
                      style={inputStyle}
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-pass-input"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        color: TOKENS.ink,
                        display: "block",
                        marginBottom: 4,
                      }}
                    >
                      Contraseña
                    </label>
                    <input
                      id="admin-new-pass-input"
                      value={adminPass}
                      onChange={(e) => setAdminPass(e.target.value)}
                      placeholder="Mínimo 4 caracteres"
                      type="password"
                      style={inputStyle}
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-pass-confirm-input"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        color: TOKENS.ink,
                        display: "block",
                        marginBottom: 4,
                      }}
                    >
                      Confirmar Contraseña
                    </label>
                    <input
                      id="admin-new-pass-confirm-input"
                      value={adminPassConfirm}
                      onChange={(e) => setAdminPassConfirm(e.target.value)}
                      placeholder="Repite la contraseña"
                      type="password"
                      style={inputStyle}
                      required
                    />
                  </div>

                  {errorCrearAdmin && (
                    <div
                      id="error-crear-admin"
                      style={{
                        fontSize: 12,
                        color: TOKENS.red,
                        background: TOKENS.redBg,
                        padding: "8px 10px",
                        borderRadius: 8,
                      }}
                    >
                      {errorCrearAdmin}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setMostrarCrearAdmin(false)}
                      style={{
                        flex: 1,
                        padding: "10px",
                        borderRadius: 8,
                        border: `1px solid ${TOKENS.line}`,
                        background: "#F8FAFC",
                        color: TOKENS.ink,
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      id="submit-crear-admin-btn"
                      type="submit"
                      disabled={guardandoAdmin}
                      style={{
                        ...primaryBtnSm,
                        flex: 1.5,
                        padding: "10px",
                        opacity: guardandoAdmin ? 0.7 : 1,
                      }}
                    >
                      {guardandoAdmin ? "Guardando..." : "Crear Administrador"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>

      <div style={{ width: "100%", maxWidth: 460, marginTop: 14 }}>
        <CopyrightFooter />
      </div>
    </div>
  );
}
