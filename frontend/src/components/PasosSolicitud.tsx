import type { EstadoSolicitud } from "@/lib/tipos";

const PASOS = ["Solicitada", "Aceptada", "Confirmada", "En curso", "Finalizada"];

function pasosCompletos(estado: EstadoSolicitud): number {
  switch (estado) {
    case "PENDIENTE_PASEADOR":
      return 1;
    case "ACEPTADO_PASEADOR":
      return 2;
    case "CONFIRMADO_DUENO":
      return 3;
    case "EN_CURSO":
      return 4;
    default:
      // FINALIZADO: recorrió el ciclo completo.
      return 5;
  }
}

interface Props {
  estado: EstadoSolicitud;
}

/**
 * Avance de la solicitud: doble confirmación (RN2: el dueño solicita, el paseador acepta, el dueño
 * confirma) y después el paseo en sí (el paseador lo inicia y lo finaliza).
 */
export default function PasosSolicitud({ estado }: Props) {
  if (estado === "CANCELADO") return null;

  const completos = pasosCompletos(estado);

  return (
    <ol className="grid grid-cols-5 gap-1.5">
      {PASOS.map((paso, i) => {
        const hecho = i < completos;
        return (
          <li key={paso}>
            <span className={`block h-1 rounded-full ${hecho ? "bg-marca-600" : "bg-zinc-200"}`} />
            <span className={`mt-1.5 block text-xs ${hecho ? "font-medium text-zinc-700" : "text-zinc-400"}`}>
              {paso}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

