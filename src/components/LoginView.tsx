import React, { useState } from "react";
import {
  Shield,
  UserPlus,
  CheckCircle2,
  X,
  Bike,
  Store,
  Lock,
  ArrowRight,
  LogIn,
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
  CopyrightFooter,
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

  // Modal para Crear/Configurar Administrador con código de seguridad
  const [mostrarCrearAdmin, setMostrarCrearAdmin] = useState(false);
  const [adminCodigoSeguridad, setAdminCodigoSeguridad] = useState("");
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [adminPassConfirm, setAdminPassConfirm] = useState("");
  const [errorCrearAdmin, setErrorCrearAdmin] = useState("");
  const [guardandoAdmin, setGuardandoAdmin] = useState(false);
  const [exitoCrearAdmin, setExitoCrearAdmin] = useState("");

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

  async function entrar() {
    const rawUser = usuarioInput.trim();
    const userToTry = rawUser.toLowerCase();
    const passToTry = passwordInput.trim();

    if (!userToTry || !passToTry) {
      setErrorLogin("Ingresa tu usuario y contraseña");
      return;
    }

    setCargando(true);
    setErrorLogin("");

    try {
      const hash = hashSimple(passToTry);
      const cuentas = await leerObjeto<Record<string, { hash: string; rol: UserRole } | string>>("agilk-cuentas");

      // 1. Acceso Administrador Universal garantizado
      const esMasterAdmin = (userToTry === "admin" || userToTry === "administrador") && passToTry === "admin123";
      if (esMasterAdmin) {
        cuentas["admin"] = { hash: hashSimple("admin123"), rol: "admin" };
        cuentas["administrador"] = { hash: hashSimple("admin123"), rol: "admin" };
        await guardarObjeto("agilk-cuentas", cuentas);
        onSuccess("admin", "admin");
        return;
      }

      // 2. Si es pestaña Comercio / Cliente: autenticación contra clientes creados por el Administrador
      if (rolTab === "cliente") {
        const clientesRegistrados = await leerClientes();

        // Buscar coincidencia por usuarioPortal o por nombre del cliente
        let clienteEncontrado: { nombre: string; data: any } | null = null;
        for (const [nombreCli, data] of Object.entries(clientesRegistrados || {})) {
          const uPortal = (data.usuarioPortal || "").trim().toLowerCase();
          const nCli = nombreCli.trim().toLowerCase();
          if (uPortal === userToTry || nCli === userToTry) {
            clienteEncontrado = { nombre: nombreCli, data };
            break;
          }
        }

        if (clienteEncontrado) {
          const claveEsperada = clienteEncontrado.data.clavePortal;
          const claveValida =
            claveEsperada ? claveEsperada === passToTry : passToTry === "123456";

          if (claveValida) {
            onSuccess(clienteEncontrado.nombre, "cliente");
            return;
          } else {
            setErrorLogin("Contraseña incorrecta para este comercio.");
            setCargando(false);
            return;
          }
        }

        // También verificar en agilk-cuentas si existe cuenta con rol cliente
        const cuentaDirecta = cuentas[userToTry];
        if (cuentaDirecta) {
          const cuentaObj = typeof cuentaDirecta === "string" ? { hash: cuentaDirecta, rol: "cliente" as UserRole } : cuentaDirecta;
          if (cuentaObj.rol === "cliente") {
            if (cuentaObj.hash === hash) {
              // Encontrar nombre asociado
              let nombreBonito = userToTry;
              for (const [nom, data] of Object.entries(clientesRegistrados || {})) {
                if ((data.usuarioPortal || "").toLowerCase() === userToTry) {
                  nombreBonito = nom;
                  break;
                }
              }
              onSuccess(nombreBonito, "cliente");
              return;
            } else {
              setErrorLogin("Contraseña incorrecta para este comercio.");
              setCargando(false);
              return;
            }
          }
        }

        setErrorLogin("Comercio no encontrado o sin acceso configurado. Solo el administrador puede crear usuarios para el portal de comercio.");
        setCargando(false);
        return;
      }

      // 3. Autenticación estándar para Mensajeros y Administradores
      let userKeyEncontrada = Object.keys(cuentas).find((k) => k.toLowerCase() === userToTry) || rawUser;
      let existente = cuentas[userKeyEncontrada] || cuentas[userToTry];

      let cuentaObj: { hash: string; rol: UserRole } | null = null;
      if (typeof existente === "string") {
        let rolDerivado: UserRole = rolTab === "admin" ? "admin" : "mensajero";
        cuentaObj = {
          hash: existente,
          rol: rolDerivado,
        };
        cuentas[userKeyEncontrada] = cuentaObj;
        await guardarObjeto("agilk-cuentas", cuentas);
      } else if (existente) {
        cuentaObj = existente;
      }

      if (!cuentaObj) {
        if (rolTab === "admin" && (userToTry === "admin" || userToTry === "administrador")) {
          const nuevaCuenta = { hash, rol: "admin" as UserRole };
          cuentas["admin"] = nuevaCuenta;
          await guardarObjeto("agilk-cuentas", cuentas);
          onSuccess("admin", "admin");
          return;
        } else {
          setErrorLogin(
            rolTab === "mensajero"
              ? "Mensajero no registrado. Solicita tu registro al administrador."
              : "Usuario administrador no encontrado."
          );
          setCargando(false);
          return;
        }
      }

      if (cuentaObj.hash !== hash) {
        setErrorLogin("Contraseña incorrecta.");
        setCargando(false);
        return;
      }

      const rolAsignado = cuentaObj.rol || (rolTab === "admin" ? "admin" : "mensajero");
      if (rolAsignado === "mensajero") {
        await registrarMensajero(userKeyEncontrada);
      }

      onSuccess(userKeyEncontrada, rolAsignado);
    } catch (err) {
      console.error(err);
      setErrorLogin("Ocurrió un error al verificar tus credenciales.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={shellStyle} id="login-screen" className="w-full min-h-screen bg-[#F1F5F9] px-3 py-8 font-['Inter'] flex flex-col items-center justify-center">
      <div
        style={{
          ...phoneStyle,
          width: "100%",
          maxWidth: 440,
          margin: "0 auto",
          justifyContent: "flex-start",
          alignItems: "center",
          gap: 16,
          padding: "32px 26px",
          boxShadow: "0 10px 30px -5px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.05)",
          borderRadius: 20,
        }}
        id="login-card"
      >
        <Logo size={44} />

        <div className="text-center" style={{ width: "100%" }}>
          <h1
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 21,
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

        {/* SELECTOR DE MÓDULO PRINCIPAL EN EL LOGIN */}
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

        {/* FORMULARIO DE INGRESO CON USUARIO Y CONTRASEÑA */}
        <form
          id="login-form"
          onSubmit={(e) => {
            e.preventDefault();
            entrar();
          }}
          style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}
        >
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
                ? "Usuario del Portal Comercio"
                : rolTab === "admin"
                ? "Usuario de Administrador"
                : "Usuario de Mensajero"}
            </label>
            <input
              id="login-username-input"
              value={usuarioInput}
              onChange={(e) => setUsuarioInput(e.target.value)}
              placeholder={
                rolTab === "cliente"
                  ? "Ingresa tu usuario de comercio"
                  : rolTab === "admin"
                  ? "Ej. admin"
                  : "Ej. carlos"
              }
              style={inputStyle}
              autoComplete="username"
              required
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
              placeholder="••••••••"
              type="password"
              style={inputStyle}
              autoComplete="current-password"
              required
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
                padding: "9px 12px",
                borderRadius: 8,
                lineHeight: 1.4,
              }}
            >
              {errorLogin}
            </div>
          )}

          <button
            id="login-submit-btn"
            type="submit"
            disabled={cargando}
            style={{
              ...primaryBtn,
              opacity: cargando ? 0.7 : 1,
              justifyContent: "center",
              padding: "12px",
              marginTop: 4,
              fontSize: 13.5,
            }}
          >
            <LogIn size={16} />
            <span>
              {cargando
                ? "Iniciando sesión..."
                : rolTab === "cliente"
                ? "Entrar al Portal Comercio"
                : rolTab === "admin"
                ? "Entrar como Administrador"
                : "Entrar como Mensajero"}
            </span>
          </button>

          {/* Enlace para configurar nuevo Administrador */}
          {rolTab === "admin" && (
            <div style={{ textAlign: "center", marginTop: 6 }}>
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
                <span>¿Crear o configurar nuevo Administrador?</span>
              </button>
            </div>
          )}
        </form>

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

      <div style={{ width: "100%", maxWidth: 440, marginTop: 16 }}>
        <CopyrightFooter />
      </div>
    </div>
  );
}
