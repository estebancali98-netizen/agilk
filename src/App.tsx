/* © Juan Esteban Rodríguez Ariza · Cali, Colombia. Todos los derechos reservados. */
import React, { useState, useEffect } from "react";
import { UserRole } from "./types";
import { LoginView } from "./components/LoginView";
import { MensajeroView } from "./components/MensajeroView";
import { AdminPanel } from "./components/AdminPanel";
import { ClienteView } from "./components/ClienteView";
import { inicializarDatosDemo } from "./services/storage";

export default function App() {
  const [nombre, setNombre] = useState<string>(() => {
    try {
      return localStorage.getItem("agilk_session_user") || "";
    } catch {
      return "";
    }
  });
  const [rol, setRol] = useState<UserRole | "">(() => {
    try {
      return (localStorage.getItem("agilk_session_role") as UserRole) || "";
    } catch {
      return "";
    }
  });
  const [iniciado, setIniciado] = useState<boolean>(false);

  useEffect(() => {
    // Inicializar cuentas demo y configuraciones si no existen en localStorage
    inicializarDatosDemo().then(() => {
      setIniciado(true);
    });
  }, []);

  function handleLoginSuccess(usuario: string, userRol: UserRole) {
    try {
      localStorage.setItem("agilk_session_user", usuario);
      localStorage.setItem("agilk_session_role", userRol);
    } catch (e) {
      console.warn("No se pudo guardar la sesión en localStorage", e);
    }
    setNombre(usuario);
    setRol(userRol);
  }

  function cerrarSesion() {
    try {
      localStorage.removeItem("agilk_session_user");
      localStorage.removeItem("agilk_session_role");
    } catch (e) {
      console.warn("No se pudo limpiar la sesión de localStorage", e);
    }
    setNombre("");
    setRol("");
  }

  if (!iniciado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F5F9] text-[#123E8F] font-medium text-sm">
        Cargando AGILK...
      </div>
    );
  }

  if (!nombre) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  if (rol === "admin") {
    return <AdminPanel onLogout={cerrarSesion} />;
  }

  if (rol === "cliente") {
    return <ClienteView clienteNombre={nombre} onLogout={cerrarSesion} />;
  }

  return <MensajeroView nombre={nombre} onLogout={cerrarSesion} />;
}
