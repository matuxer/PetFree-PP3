"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useUsuarioActual } from "@/hooks/useUsuarioActual";
import {
  ApiError,
  aceptarSolicitud,
  cancelarSolicitud,
  confirmarSolicitud,
  listarMisSolicitudes,
  listarSolicitudesRecibidas,
  rechazarSolicitud,
} from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { Solicitud } from "@/lib/tipos";
import EncabezadoPagina from "@/components/EncabezadoPagina";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import EstadoVacio from "@/components/EstadoVacio";
import TarjetaSolicitud from "@/components/TarjetaSolicitud";

type Accion = "aceptar" | "rechazar" | "confirmar" | "cancelar";

export default function SolicitudesPage() {
  const usuario = useUsuarioActual();
  const esPaseador = usuario.rol === "PASEADOR";

  const [solicitudes, setSolicitudes] = useState<Solicitud[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [idEnAccion, setIdEnAccion] = useState<number | null>(null);

  useEffect(() => {
    let vigente = true;
    const listar = esPaseador ? listarSolicitudesRecibidas : listarMisSolicitudes;
    listar()
      .then((datos) => {
        if (vigente) setSolicitudes(datos);
      })
      .catch((e) => {
        if (vigente) setError(e instanceof ApiError ? e.message : "No se pudieron cargar las solicitudes.");
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [esPaseador]);

  async function manejarAccion(solicitud: Solicitud, accion: Accion) {
    if (accion === "rechazar" && !confirm("¿Rechazar esta solicitud?")) return;
    if (accion === "cancelar" && !confirm("¿Cancelar esta solicitud?")) return;

    setError(null);
    setIdEnAccion(solicitud.id);
    try {
      let actualizada: Solicitud;
      switch (accion) {
        case "aceptar":
          actualizada = await aceptarSolicitud(solicitud.id);
          break;
        case "rechazar":
          actualizada = await rechazarSolicitud(solicitud.id);
          break;
        case "confirmar":
          actualizada = await confirmarSolicitud(solicitud.id);
          break;
        case "cancelar":
          actualizada = await cancelarSolicitud(solicitud.id);
          break;
      }
      setSolicitudes((actuales) => actuales?.map((s) => (s.id === actualizada.id ? actualizada : s)) ?? actuales);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo completar la acción.");
      // La otra parte pudo haber cambiado el estado (por ejemplo, un 409): se trae la lista actualizada.
      const listar = esPaseador ? listarSolicitudesRecibidas : listarMisSolicitudes;
      listar()
        .then(setSolicitudes)
        .catch((errorRecarga) =>
          setError(errorRecarga instanceof ApiError ? errorRecarga.message : "No se pudo actualizar la lista."),
        );
    } finally {
      setIdEnAccion(null);
    }
  }

  const activas: Solicitud[] = [];
  const historial: Solicitud[] = [];
  for (const s of solicitudes ?? []) {
    if (s.estado === "CANCELADO" || s.estado === "FINALIZADO") {
      historial.push(s);
    } else {
      activas.push(s);
    }
  }

  function grilla(lista: Solicitud[]) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {lista.map((s) => (
          <TarjetaSolicitud
            key={s.id}
            solicitud={s}
            rol={usuario.rol}
            actuando={idEnAccion === s.id}
            onAccion={(accion) => manejarAccion(s, accion)}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo={esPaseador ? "Solicitudes recibidas" : "Mis solicitudes"}
        descripcion={
          esPaseador
            ? "Aceptá o rechazá los pedidos de servicio que te llegaron."
            : "Seguí el estado de tus pedidos de servicio."
        }
      >
        {!esPaseador && (
          <Link href="/paseadores" className={estilos.botonPrimario}>
            Nueva solicitud
          </Link>
        )}
      </EncabezadoPagina>

      {cargando && <EstadoCarga mensaje="Cargando solicitudes..." />}

      {!cargando && error && <EstadoError mensaje={error} />}

      {!cargando && solicitudes !== null && (
        solicitudes.length === 0 ? (
          <EstadoVacio
            mensaje={
              esPaseador ? "Todavía no recibiste solicitudes." : "Todavía no hiciste ninguna solicitud."
            }
          />
        ) : (
          <div className="space-y-8">
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">
                En curso <span className="font-normal text-zinc-400">({activas.length})</span>
              </h2>
              {activas.length === 0 ? <EstadoVacio mensaje="No hay solicitudes en curso." /> : grilla(activas)}
            </section>

            {historial.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-zinc-900">
                  Historial <span className="font-normal text-zinc-400">({historial.length})</span>
                </h2>
                {grilla(historial)}
              </section>
            )}
          </div>
        )
      )}
    </div>
  );
}
