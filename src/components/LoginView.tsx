import React, { useState } from "react";
import { Shield, Bike, UserPlus, CheckCircle2, X } from "lucide-react";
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
} from "./Common";
import {
  leerObjeto,
  guardarObjeto,
  hashSimple,
  registrarMensajero,
  crearCuentaAdmin,
} from "../services/storage";

interface LoginViewProps {
  onSuccess: (usuario: string, rol: UserRole) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const [usuarioInput, setUsuarioInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [errorLogin, setErrorLogin] = useState("");
  const [cargando, setCargando] = useState(false);

  // Modal / Sección para Crear Administrador
  const [mostrarCrearAdmin, setMostrarCrearAdmin] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [adminPassConfirm, setAdminPassConfirm] = useState("");
  const [errorCrearAdmin, setErrorCrearAdmin] = useState("");
  const [guardandoAdmin, setGuardandoAdmin] = useState(false);
  const [exitoCrearAdmin, setExitoCrearAdmin] = useState("");

  async function handleCrearAdmin() {
    setErrorCrearAdmin("");
    setExitoCrearAdmin("");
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

  async function entrar(customUser?: string, customPass?: string) {
    const userToTry = (customUser !== undefined ? customUser : usuarioInput).trim();
    const passToTry = customPass !== undefined ? customPass : passwordInput;

    if (!userToTry || !passToTry) {
      setErrorLogin("Completa usuario y contraseña");
      return;
    }

    setCargando(true);
    setErrorLogin("");

    try {
      const cuentas = await leerObjeto<Record<string, { hash: string; rol: UserRole } | string>>("agilk-cuentas");
      const hash = hashSimple(passToTry);
      let existente = cuentas[userToTry];

      let cuentaObj: { hash: string; rol: UserRole } | null = null;
      if (typeof existente === "string") {
        cuentaObj = {
          hash: existente,
          rol: userToTry.toLowerCase() === "admin" ? "admin" : "mensajero",
        };
        cuentas[userToTry] = cuentaObj;
        await guardarObjeto("agilk-cuentas", cuentas);
      } else if (existente) {
        cuentaObj = existente;
      }

      if (!cuentaObj) {
        if (userToTry.toLowerCase() === "admin") {
          // Primera vez de admin: registra la clave ingresada
          const nuevaCuenta = { hash, rol: "admin" as UserRole };
          cuentas[userToTry] = nuevaCuenta;
          await guardarObjeto("agilk-cuentas", cuentas);
          onSuccess(userToTry, "admin");
          return;
        } else {
          setErrorLogin("Ese usuario no existe. Pídele al administrador que te cree una cuenta.");
          setCargando(false);
          return;
        }
      } else if (cuentaObj.hash !== hash) {
        setErrorLogin("Contraseña incorrecta");
        setCargando(false);
        return;
      }

      const rolAsignado = cuentaObj.rol || (userToTry.toLowerCase() === "admin" ? "admin" : "mensajero");
      if (rolAsignado === "mensajero") {
        await registrarMensajero(userToTry);
      }

      onSuccess(userToTry, rolAsignado);
    } catch (err) {
      console.error(err);
      setErrorLogin("Ocurrió un error al verificar tus credenciales.");
    } finally {
      setCargando(false);
    }
  }

  const fillAndSubmit = (u: string, p: string) => {
    setUsuarioInput(u);
    setPasswordInput(p);
    entrar(u, p);
  };

  return (
    <div style={shellStyle} id="login-screen">
      <div
        style={{
          ...phoneStyle,
          justifyContent: "center",
          alignItems: "center",
          gap: 24,
        }}
        id="login-card"
      >
        <Logo size={42} />

        <div className="text-center">
          <h1
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 18,
              color: TOKENS.blueDeep,
            }}
          >
            Portal de Entregas
          </h1>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              color: TOKENS.muted,
              fontSize: 13,
              marginTop: 4,
            }}
          >
            Responsabilidad y confianza
          </div>
        </div>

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
              Usuario
            </label>
            <input
              id="login-username-input"
              value={usuarioInput}
              onChange={(e) => setUsuarioInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && entrar()}
              placeholder="Ej. admin o tu usuario"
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
            }}
          >
            {cargando ? "Iniciando sesión..." : "Entrar"}
          </button>

          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11.5,
              color: TOKENS.muted,
              textAlign: "center",
              marginTop: 4,
            }}
          >
            Tu usuario debe estar creado por el administrador.
          </div>

          {/* Botón para crear/configurar nuevo Administrador */}
          <div style={{ textAlign: "center", marginTop: 4 }}>
            <button
              id="btn-open-crear-admin"
              type="button"
              onClick={() => {
                setErrorCrearAdmin("");
                setExitoCrearAdmin("");
                setMostrarCrearAdmin(true);
              }}
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 12,
                fontWeight: 600,
                color: TOKENS.blue,
                background: "transparent",
                border: "none",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "4px 8px",
                borderRadius: 6,
              }}
            >
              <UserPlus size={14} />
              ¿Crear o configurar nuevo usuario Administrador?
            </button>
          </div>

          {/* Accesos rápidos de prueba */}
          <div
            id="quick-demo-accounts"
            style={{
              marginTop: 10,
              paddingTop: 12,
              borderTop: `1px dashed ${TOKENS.line}`,
            }}
          >
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 11,
                fontWeight: 600,
                color: TOKENS.muted,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 8,
                textAlign: "center",
              }}
            >
              Accesos de prueba rápida
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                id="demo-admin-btn"
                type="button"
                onClick={() => fillAndSubmit("admin", "admin123")}
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: "8px 8px",
                  borderRadius: 8,
                  border: `1px solid ${TOKENS.line}`,
                  background: "#F8FAFC",
                  color: TOKENS.blueDeep,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                <Shield size={13} color={TOKENS.blue} />
                Admin (admin)
              </button>

              <button
                id="demo-mensajero-btn"
                type="button"
                onClick={() => fillAndSubmit("carlos", "123456")}
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: "8px 8px",
                  borderRadius: 8,
                  border: `1px solid ${TOKENS.line}`,
                  background: "#F8FAFC",
                  color: TOKENS.blueDeep,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                <Bike size={13} color={TOKENS.blue} />
                Mensajero (carlos)
              </button>
            </div>
          </div>
        </div>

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
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: 16,
            }}
          >
            <div
              id="modal-crear-admin-content"
              style={{
                ...cardStyle,
                width: "100%",
                maxWidth: 380,
                backgroundColor: "#fff",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                borderRadius: 16,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div className="bg-[#123E8F]/10 p-2 rounded-lg">
                    <Shield size={18} color={TOKENS.blue} />
                  </div>
                  <div>
                    <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, color: TOKENS.blueDeep, margin: 0 }}>
                      Crear Administrador
                    </h2>
                    <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 11.5, color: TOKENS.muted }}>
                      Acceso total al panel de control
                    </span>
                  </div>
                </div>
                <button
                  id="close-crear-admin-btn"
                  onClick={() => setMostrarCrearAdmin(false)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: TOKENS.muted, padding: 4 }}
                >
                  <X size={18} />
                </button>
              </div>

              {exitoCrearAdmin ? (
                <div
                  id="crear-admin-exito-msg"
                  style={{
                    backgroundColor: TOKENS.greenBg,
                    color: TOKENS.green,
                    padding: "12px 14px",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "'Inter', sans-serif",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={18} />
                  {exitoCrearAdmin}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCrearAdmin();
                  }}
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  <div>
                    <label
                      htmlFor="admin-new-username"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        color: TOKENS.ink,
                        display: "block",
                        marginBottom: 4,
                      }}
                    >
                      Nombre de Usuario Administrador
                    </label>
                    <input
                      id="admin-new-username"
                      value={adminUser}
                      onChange={(e) => setAdminUser(e.target.value)}
                      placeholder="Ej. admin o tu_nombre"
                      style={inputStyle}
                      autoFocus
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-password"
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
                      id="admin-new-password"
                      type="password"
                      value={adminPass}
                      onChange={(e) => setAdminPass(e.target.value)}
                      placeholder="Mínimo 4 caracteres"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-new-password-confirm"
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
                      id="admin-new-password-confirm"
                      type="password"
                      value={adminPassConfirm}
                      onChange={(e) => setAdminPassConfirm(e.target.value)}
                      placeholder="Repite la contraseña"
                      style={inputStyle}
                    />
                  </div>

                  {errorCrearAdmin && (
                    <div
                      id="admin-new-error"
                      style={{
                        backgroundColor: TOKENS.redBg,
                        color: TOKENS.red,
                        padding: "8px 10px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontFamily: "'Inter', sans-serif",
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
    </div>
  );
}
