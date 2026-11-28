import { estilos } from "@/lib/estilos";
import { formatearDuracion, formatearFecha, formatearTurno } from "@/lib/formato";
import type { Rol, Solicitud } from "@/lib/tipos";
import EstadoSolicitudBadge from "./EstadoSolicitudBadge";
import PasosSolicitud from "./PasosSolicitud";

type Accion = "aceptar" | "rechazar" | "confirmar" | "cancelar";

interface Props {
  solicitud: Solicitud;
  rol: Rol;
  actuando: boolean;
  onAccion: (accion: Accion) => void;
}

/** Texto que le indica a cada parte qué falta para avanzar. */
function siguientePaso(solicitud: Solicitud, rol: Rol): string | null {
  if (solicitud.estado === "PENDIENTE_PASEADOR") {
    return rol === "PASEADOR" ? "Esperando tu respuesta." : "Esperando que el paseador acepte.";
  }
  if (solicitud.estado === "ACEPTADO_PASEADOR") {
    return rol === "DUENO" ? "El paseador aceptó. Confirmá para cerrar el servicio." : "Esperando la confirmación del dueño.";
  }
  if (solicitud.estado === "CONFIRMADO_DUENO") {
    return "Servicio confirmado por ambas partes.";
  }
  return null;
}

export default function TarjetaSolicitud({ solicitud, rol, actuando, onAccion }: Props) {
  const contraparteEtiqueta = rol === "DUENO" ? "Paseador" : "Dueño";
  const contraparteNombre = rol === "DUENO" ? solicitud.paseadorNombre : solicitud.duenoNombre;

  const puedeAceptarORechazar = rol === "PASEADOR" && solicitud.estado === "PENDIENTE_PASEADOR";
  const puedeConfirmar = rol === "DUENO" && solicitud.estado === "ACEPTADO_PASEADOR";
  const puedeCancelar =
    (rol === "DUENO" && (solicitud.estado === "PENDIENTE_PASEADOR" || solicitud.estado === "ACEPTADO_PASEADOR")) ||
    (rol === "PASEADOR" && solicitud.estado === "ACEPTADO_PASEADOR");
  const hayAcciones = puedeAceptarORechazar || puedeConfirmar || puedeCancelar;
  const mensaje = siguientePaso(solicitud, rol);

  return (
    <article className={`${estilos.tarjeta} flex flex-col`}>
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-zinc-900">{solicitud.tipoServicioNombre}</h3>
            <p className="text-sm text-zinc-500">Mascota: {solicitud.mascotaNombre}</p>
          </div>
          <EstadoSolicitudBadge estado={solicitud.estado} />
        </div>

        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">{contraparteEtiqueta}</dt>
            <dd className="text-right font-medium text-zinc-900">{contraparteNombre ?? "—"}</dd>
          </div>
          {solicitud.duracionHoras !== null && (
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Duración</dt>
              <dd className="text-right font-medium text-zinc-900">{formatearDuracion(solicitud.duracionHoras)}</dd>
            </div>
          )}
          {solicitud.direccion && (
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-zinc-500">Dirección</dt>
              <dd className="text-right font-medium text-zinc-900">{solicitud.direccion}</dd>
            </div>
          )}
          {solicitud.fechaHoraInicio && (
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Turno</dt>
              <dd className="text-right font-medium text-zinc-900">{formatearTurno(solicitud.fechaHoraInicio)} h</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Creada</dt>
            <dd className="text-right text-zinc-700">{formatearFecha(solicitud.createdAt)}</dd>
          </div>
        </dl>

        <PasosSolicitud estado={solicitud.estado} />
      </div>

      {(mensaje || hayAcciones) && (
        <div className="mt-auto space-y-3 border-t border-zinc-100 bg-zinc-50/60 px-5 py-4">
          {mensaje && <p className="text-sm text-zinc-600">{mensaje}</p>}

          {hayAcciones && (
            <div className="flex flex-wrap gap-2">
              {puedeAceptarORechazar && (
                <>
                  <button type="button" disabled={actuando} onClick={() => onAccion("aceptar")} className={estilos.botonPrimario}>
                    Aceptar
                  </button>
                  <button type="button" disabled={actuando} onClick={() => onAccion("rechazar")} className={estilos.botonPeligro}>
                    Rechazar
                  </button>
                </>
              )}

              {puedeConfirmar && (
                <button type="button" disabled={actuando} onClick={() => onAccion("confirmar")} className={estilos.botonPrimario}>
                  Confirmar
                </button>
              )}

              {puedeCancelar && (
                <button type="button" disabled={actuando} onClick={() => onAccion("cancelar")} className={estilos.botonPeligro}>
                  Cancelar solicitud
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
