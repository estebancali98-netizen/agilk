import React, { useState, useEffect } from "react";
import { UserRole } from "./types";
import { LoginView } from "./components/LoginView";
import { MensajeroView } from "./components/MensajeroView";
import { AdminPanel } from "./components/AdminPanel";
import { inicializarDatosDemo } from "./services/storage";

export default function App() {
  const [nombre, setNombre] = useState<string>("");
  const [rol, setRol] = useState<UserRole | "">("");
  const [iniciado, setIniciado] = useState<boolean>(false);

  useEffect(() => {
    // Inicializar cuentas demo y configuraciones si no existen en localStorage
    inicializarDatosDemo().then(() => {
      setIniciado(true);
    });
  }, []);

  function handleLoginSuccess(usuario: string, userRol: UserRole) {
    setNombre(usuario);
    setRol(userRol);
  }

  function cerrarSesion() {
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

  return <MensajeroView nombre={nombre} onLogout={cerrarSesion} />;
}
