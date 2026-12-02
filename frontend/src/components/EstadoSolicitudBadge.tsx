import type { EstadoSolicitud } from "@/lib/tipos";

const INFO_ESTADO: Record<EstadoSolicitud, { etiqueta: string; punto: string }> = {
  PENDIENTE_PASEADOR: { etiqueta: "Pendiente", punto: "bg-amber-500" },
  ACEPTADO_PASEADOR: { etiqueta: "Aceptada", punto: "bg-sky-500" },
  CONFIRMADO_DUENO: { etiqueta: "Confirmada", punto: "bg-marca-600" },
  EN_CURSO: { etiqueta: "En curso", punto: "bg-indigo-500" },
  FINALIZADO: { etiqueta: "Finalizada", punto: "bg-zinc-400" },
  CANCELADO: { etiqueta: "Cancelada", punto: "bg-red-500" },
};

interface Props {
  estado: EstadoSolicitud;
}

export default function EstadoSolicitudBadge({ estado }: Props) {
  const info = INFO_ESTADO[estado];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
      <span className={`h-1.5 w-1.5 rounded-full ${info.punto}`} />
      {info.etiqueta}
    </span>
  );
}
