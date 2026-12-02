"use client";

import { estilos } from "@/lib/estilos";
import { aFechaIso, formatearDiaCorto, formatearDiaLargo, formatearMes } from "@/lib/formato";
import type { DiaBloqueado, TipoBloqueo } from "@/lib/tipos";

const DIAS_SEMANA = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

const BASE_DIA =
  "h-9 w-full rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-1";

function claseDia(disponible: boolean, seleccionado: boolean): string {
  if (seleccionado) return `${BASE_DIA} bg-marca-700 font-semibold text-white`;
  if (disponible) return `${BASE_DIA} bg-marca-50 font-medium text-marca-900 hover:bg-marca-100`;
  return `${BASE_DIA} cursor-not-allowed text-zinc-300`;
}

// Los días bloqueados se distinguen de los días sin atención: tienen un motivo que se muestra al pasar el mouse.
function claseBloqueado(tipo: TipoBloqueo): string {
  if (tipo === "FERIADO") return `${BASE_DIA} cursor-not-allowed bg-amber-50 text-amber-700`;
  if (tipo === "OCUPADO") return `${BASE_DIA} cursor-not-allowed bg-zinc-100 text-zinc-600 line-through`;
  return `${BASE_DIA} cursor-not-allowed text-zinc-300`;
}

const CLASE_NAVEGACION =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 disabled:cursor-not-allowed disabled:opacity-40";

interface Props {
  anio: number;
  /** Mes que se está mostrando, de 1 a 12. */
  mes: number;
  /** Fechas "AAAA-MM-DD" con al menos un horario libre. Las demás se muestran deshabilitadas. */
  diasDisponibles: string[];
  /** Domingos, feriados y días en que el paseador ya tiene una solicitud, con su motivo. */
  bloqueados: DiaBloqueado[];
  /** Último día en que se puede reservar ("AAAA-MM-DD"), o null mientras todavía no se sabe. */
  reservaHasta: string | null;
  fechaSeleccionada: string | null;
  cargando: boolean;
  puedeIrAtras: boolean;
  puedeIrAdelante: boolean;
  onSeleccionar: (fecha: string) => void;
  onCambiarMes: (delta: -1 | 1) => void;
}

/**
 * Calendario de un mes. No pide datos ni guarda estado: la pantalla que lo usa le dice qué mes
 * mostrar y qué días están disponibles, y él avisa cuándo el usuario elige un día o cambia de mes.
 */
export default function CalendarioTurnos({
  anio,
  mes,
  diasDisponibles,
  bloqueados,
  reservaHasta,
  fechaSeleccionada,
  cargando,
  puedeIrAtras,
  puedeIrAdelante,
  onSeleccionar,
  onCambiarMes,
}: Props) {
  const disponibles = new Set(diasDisponibles);
  const bloqueoPorFecha = new Map(bloqueados.map((b) => [b.fecha, b]));
  // Los domingos son muchos y siempre iguales: se explican en el texto de ayuda, no se listan.
  const sinAtencion = bloqueados.filter((b) => b.tipo !== "DOMINGO");

  // getDay() devuelve 0 para domingo; con la semana empezando en lunes, el lunes es 0 y el domingo 6.
  const lugaresVacios = (new Date(anio, mes - 1, 1).getDay() + 6) % 7;
  // El día 0 del mes siguiente es el último día de este mes.
  const diasDelMes = new Date(anio, mes, 0).getDate();

  const celdas: (number | null)[] = [
    ...Array.from({ length: lugaresVacios }, () => null),
    ...Array.from({ length: diasDelMes }, (_, i) => i + 1),
  ];

  const limite = reservaHasta ? ` Se puede reservar hasta el ${formatearDiaCorto(reservaHasta)}.` : "";
  let mensaje = `Los días resaltados tienen horarios libres. No se atiende los domingos.${limite}`;
  if (cargando) mensaje = "Buscando días disponibles...";
  else if (diasDisponibles.length === 0) {
    mensaje = puedeIrAdelante
      ? "No hay días con horarios libres este mes. Probá con el siguiente."
      : `No hay días con horarios libres este mes.${limite}`;
  }

  return (
    <div role="group" aria-label="Calendario de turnos">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onCambiarMes(-1)}
          disabled={!puedeIrAtras}
          aria-label="Mes anterior"
          className={CLASE_NAVEGACION}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <h3 className="text-sm font-semibold text-zinc-900" aria-live="polite">
          {formatearMes(anio, mes)}
        </h3>
        <button
          type="button"
          onClick={() => onCambiarMes(1)}
          disabled={!puedeIrAdelante}
          aria-label="Mes siguiente"
          className={CLASE_NAVEGACION}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className={`mt-3 grid grid-cols-7 gap-1 ${cargando ? "opacity-60" : ""}`}>
        {DIAS_SEMANA.map((nombre, i) => (
          <span key={i} aria-hidden="true" className="pb-1 text-center text-xs font-medium text-zinc-500">
            {nombre}
          </span>
        ))}

        {celdas.map((dia, i) => {
          if (dia === null) return <span key={`vacio-${i}`} />;

          const fecha = aFechaIso(anio, mes, dia);
          const bloqueo = bloqueoPorFecha.get(fecha);

          if (bloqueo) {
            // aria-disabled (y no disabled) para que el navegador muestre el motivo al pasar el mouse.
            return (
              <button
                key={fecha}
                type="button"
                aria-disabled="true"
                title={bloqueo.motivo}
                aria-label={`${formatearDiaLargo(fecha)}, no disponible: ${bloqueo.motivo}`}
                className={claseBloqueado(bloqueo.tipo)}
              >
                {dia}
              </button>
            );
          }

          const disponible = disponibles.has(fecha);
          const seleccionado = fecha === fechaSeleccionada;

          return (
            <button
              key={fecha}
              type="button"
              disabled={!disponible}
              aria-pressed={seleccionado}
              aria-label={`${formatearDiaLargo(fecha)}${disponible ? "" : ", sin horarios libres"}`}
              onClick={() => onSeleccionar(fecha)}
              className={claseDia(disponible, seleccionado)}
            >
              {dia}
            </button>
          );
        })}
      </div>

      <p role="status" className={estilos.ayuda}>
        {mensaje}
      </p>
      {sinAtencion.length > 0 && !cargando && (
        <p className={estilos.ayuda}>
          Sin atención: {sinAtencion.map((b) => `${formatearDiaCorto(b.fecha)} (${b.motivo})`).join(", ")}.
        </p>
      )}
    </div>
  );
}
