"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, obtenerUsuarioActual } from "@/lib/api";
import { cerrarSesion as limpiarSesion, obtenerToken, obtenerUsuarioGuardado } from "@/lib/auth";
import type { Usuario } from "@/lib/tipos";

interface EstadoAuth {
  usuario: Usuario | null;
  cargando: boolean;
  cerrarSesion: () => void;
}

/** Protege rutas privadas: redirige a /login si no hay sesión válida. */
export function useAuth(): EstadoAuth {
  const router = useRouter();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;

    async function verificarSesion() {
      const token = obtenerToken();
      if (!token) {
        router.replace("/login");
        return;
      }

      const guardado = obtenerUsuarioGuardado();
      if (guardado && vigente) setUsuario(guardado);

      try {
        const actual = await obtenerUsuarioActual();
        if (vigente) setUsuario(actual);
      } catch (e) {
        if (!vigente) return;
        // Solo un 401 significa sesión inválida. Si el backend no responde (por ejemplo,
        // mientras se reinicia), se mantiene la sesión con el usuario guardado.
        const sesionInvalida = e instanceof ApiError && e.status === 401;
        if (sesionInvalida || !guardado) {
          limpiarSesion();
          router.replace("/login");
        }
      } finally {
        if (vigente) setCargando(false);
      }
    }

    verificarSesion();
    return () => {
      vigente = false;
    };
  }, [router]);

  function cerrarSesion() {
    limpiarSesion();
    router.replace("/login");
  }

  return { usuario, cargando, cerrarSesion };
}
