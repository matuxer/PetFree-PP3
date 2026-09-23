"use client";

import { createContext, useContext } from "react";
import type { Usuario } from "@/lib/tipos";

export const UsuarioContext = createContext<Usuario | null>(null);

/** Solo se usa dentro de las rutas privadas, donde el layout ya garantizó la sesión. */
export function useUsuarioActual(): Usuario {
  const usuario = useContext(UsuarioContext);
  if (!usuario) {
    throw new Error("useUsuarioActual debe usarse dentro de una ruta privada autenticada");
  }
  return usuario;
}
