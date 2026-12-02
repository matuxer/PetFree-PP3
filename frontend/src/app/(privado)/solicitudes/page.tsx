"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useUsuarioActual } from "@/hooks/useUsuarioActual";
import {
  ApiError,
  aceptarSolicitud,
  cancelarSolicitud,
  confirmarSolicitud,
  finalizarSolicitud,
  iniciarSolicitud,
  listarMisSolicitudes,
  listarSolicitudesRecibidas,
  rechazarSolicitud,
} from "@/lib/api";
import type { Solicitud } from "@/lib/tipos";
import EncabezadoPagina from "@/components/EncabezadoPagina";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import EstadoVacio from "@/components/EstadoVacio";
import TarjetaSolicitud, { type Accion } from "@/components/TarjetaSolicitud";
import Boton, { clasesBoton } from "@/components/Boton";
import Modal from "@/components/Modal";
import FormularioCalificacion from "@/components/FormularioCalificacion";
import { useToast } from "@/components/ToastProvider";

/** Acciones que van directo al backend (calificar abre un formulario aparte). */
type AccionDirecta = Exclude<Accion, "calificar">;

interface Confirmacion {
  solicitud: Solicitud;
  accion: "rechazar" | "cancelar";
}

const MENSAJE_EXITO: Record<AccionDirecta, string> = {
  aceptar: "Solicitud aceptada",
  rechazar: "Solicitud rechazada",
  confirmar: "Solicitud confirmada",
  cancelar: "Solicitud cancelada",
  iniciar: "Paseo iniciado",
  finalizar: "Paseo finalizado",
};

export default function SolicitudesPage() {
  const usuario = useUsuarioActual();
  const esPaseador = usuario.rol === "PASEADOR";

  const [solicitudes, setSolicitudes] = useState<Solicitud[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [idEnAccion, setIdEnAccion] = useState<number | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [aCalificar, setACalificar] = useState<Solicitud | null>(null);
  const { mostrarToast } = useToast();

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

  function manejarAccion(solicitud: Solicitud, accion: Accion) {
    if (accion === "calificar") {
      setACalificar(solicitud);
      return;
    }
    if (accion === "rechazar" || accion === "cancelar") {
      setConfirmacion({ solicitud, accion });
      return;
    }
    ejecutarAccion(solicitud, accion);
  }

  function confirmarAccion() {
    if (!confirmacion) return;
    const { solicitud, accion } = confirmacion;
    setConfirmacion(null);
    ejecutarAccion(solicitud, accion);
  }

  function marcarCalificada() {
    if (!aCalificar) return;
    const id = aCalificar.id;
    setACalificar(null);
    setSolicitudes((actuales) => actuales?.map((s) => (s.id === id ? { ...s, calificada: true } : s)) ?? actuales);
    mostrarToast("¡Gracias por tu calificación!");
  }

  async function ejecutarAccion(solicitud: Solicitud, accion: AccionDirecta) {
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
        case "iniciar":
          actualizada = await iniciarSolicitud(solicitud.id);
          break;
        case "finalizar":
          actualizada = await finalizarSolicitud(solicitud.id);
          break;
      }
      setSolicitudes((actuales) => actuales?.map((s) => (s.id === actualizada.id ? actualizada : s)) ?? actuales);
      mostrarToast(MENSAJE_EXITO[accion]);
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
          <Link href="/paseadores" className={clasesBoton("primario")}>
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

      <Modal
        abierto={confirmacion !== null}
        titulo={confirmacion?.accion === "rechazar" ? "Rechazar solicitud" : "Cancelar solicitud"}
        onCerrar={() => setConfirmacion(null)}
      >
        <p className="text-sm text-zinc-600">
          ¿Seguro que querés {confirmacion?.accion === "rechazar" ? "rechazar" : "cancelar"} la solicitud de{" "}
          <strong>{confirmacion?.solicitud.tipoServicioNombre}</strong> para{" "}
          <strong>{confirmacion?.solicitud.mascotaNombre}</strong>?
        </p>

        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={() => setConfirmacion(null)}>
            Volver
          </Boton>
          <Boton variante="peligro" onClick={confirmarAccion}>
            {confirmacion?.accion === "rechazar" ? "Sí, rechazar" : "Sí, cancelar"}
          </Boton>
        </div>
      </Modal>

      <Modal abierto={aCalificar !== null} titulo="Calificar servicio" onCerrar={() => setACalificar(null)}>
        {aCalificar && (
          <FormularioCalificacion
            key={aCalificar.id}
            solicitud={aCalificar}
            onCalificada={marcarCalificada}
            onCancelar={() => setACalificar(null)}
          />
        )}
      </Modal>
    </div>
  );
}