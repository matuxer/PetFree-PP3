"use client";

import { useAuth } from "@/hooks/useAuth";
import { UsuarioContext } from "@/hooks/useUsuarioActual";
import Navbar from "@/components/Navbar";
import EstadoCarga from "@/components/EstadoCarga";

export default function PrivadoLayout({ children }: { children: React.ReactNode }) {
  const { usuario, cargando, cerrarSesion } = useAuth();

  if (cargando || !usuario) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EstadoCarga mensaje="Verificando sesión..." />
      </div>
    );
  }

  return (
    <UsuarioContext.Provider value={usuario}>
      <div className="flex flex-1 flex-col">
        <Navbar usuario={usuario} onCerrarSesion={cerrarSesion} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      </div>
    </UsuarioContext.Provider>
  );
}
