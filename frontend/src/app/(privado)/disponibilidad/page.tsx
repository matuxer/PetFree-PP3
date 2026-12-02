"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useUsuarioActual } from "@/hooks/useUsuarioActual";
import { ApiError, guardarMiDisponibilidad, obtenerDisponibilidad } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { FranjaHoraria } from "@/lib/tipos";
import EncabezadoPagina from "@/components/EncabezadoPagina";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const CLASE_HORA =
  "rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 shadow-sm focus:border-marca-600 focus:outline-none focus:ring-2 focus:ring-marca-600/20";

// Cada fila de la pantalla es una franja. "clave" solo sirve para que React distinga las filas al
// agregar o quitar: no se envía al backend.
interface Fila {
  clave: number;
  desde: string;
  hasta: string;
}

// Índice 0 = lunes ... 6 = domingo. El día de la semana que usa la API es el índice + 1.
type Semana = Fila[][];

let ultimaClave = 0;
function nuevaClave(): number {
  ultimaClave += 1;
  return ultimaClave;
}

/** Pasa la lista plana que devuelve la API ([{diaSemana: 1, ...}, ...]) a una lista de filas por día. */
function armarSemana(franjas: FranjaHoraria[]): Semana {
  const semana: Semana = Array.from({ length: 7 }, () => []);
  for (const franja of franjas) {
    const dia = franja.diaSemana - 1;
    // Los domingos no se atiende (índice 6): si hubiera una franja guardada, no se muestra.
    if (dia < 0 || dia > 5) continue;
    // El backend manda "09:00"; slice(0, 5) también soporta "09:00:00".
    semana[dia].push({ clave: nuevaClave(), desde: franja.horaDesde.slice(0, 5), hasta: franja.horaHasta.slice(0, 5) });
  }
  return semana;
}

/** Devuelve el primer problema que encuentra, o null si todo está bien. El backend lo vuelve a validar. */
function validar(semana: Semana): string | null {
  for (let dia = 0; dia < 7; dia++) {
    // Las horas "HH:mm" se comparan bien como texto: "09:00" < "13:00".
    const ordenadas = [...semana[dia]].sort((a, b) => a.desde.localeCompare(b.desde));

    for (let i = 0; i < ordenadas.length; i++) {
      const franja = ordenadas[i];
      if (!franja.desde || !franja.hasta) return `${DIAS[dia]}: completá la hora de inicio y la de fin.`;
      if (franja.desde >= franja.hasta) return `${DIAS[dia]}: la hora de inicio tiene que ser anterior a la de fin.`;
      if (i > 0 && franja.desde < ordenadas[i - 1].hasta) return `${DIAS[dia]}: hay franjas que se superponen.`;
    }
  }
  return null;
}

export default function DisponibilidadPage() {
  const usuario = useUsuarioActual();

  const [semana, setSemana] = useState<Semana | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    if (usuario.rol !== "PASEADOR") return;
    let vigente = true;
    obtenerDisponibilidad(usuario.id)
      .then((franjas) => {
        if (vigente) setSemana(armarSemana(franjas));
      })
      .catch((e) => {
        if (vigente) setErrorCarga(e instanceof ApiError ? e.message : "No se pudo cargar tu disponibilidad.");
      });
    return () => {
      vigente = false;
    };
  }, [usuario.rol, usuario.id]);

  if (usuario.rol !== "PASEADOR") {
    return <EstadoError mensaje="Solo los paseadores pueden cargar su disponibilidad." />;
  }
  if (errorCarga) {
    return <EstadoError mensaje={errorCarga} />;
  }
  if (!semana) {
    return <EstadoCarga mensaje="Cargando tu disponibilidad..." />;
  }

  // Cualquier cambio en las filas deja el guardado anterior como "viejo".
  function modificarDia(dia: number, cambiar: (filas: Fila[]) => Fila[]) {
    setSemana((actual) => actual && actual.map((filas, i) => (i === dia ? cambiar(filas) : filas)));
    setGuardado(false);
    setErrorGuardado(null);
  }

  function agregarFranja(dia: number) {
    modificarDia(dia, (filas) => {
      // Sugerencia editable: la primera franja de la mañana, y las siguientes de tarde.
      const sugerida = filas.length === 0 ? { desde: "09:00", hasta: "13:00" } : { desde: "15:00", hasta: "19:00" };
      return [...filas, { clave: nuevaClave(), ...sugerida }];
    });
  }

  function quitarFranja(dia: number, clave: number) {
    modificarDia(dia, (filas) => filas.filter((f) => f.clave !== clave));
  }

  function cambiarHora(dia: number, clave: number, campo: "desde" | "hasta", valor: string) {
    modificarDia(dia, (filas) => filas.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));
  }

  async function manejarGuardar(evento: FormEvent) {
    evento.preventDefault();
    if (!semana) return;

    const problema = validar(semana);
    if (problema) {
      setErrorGuardado(problema);
      setGuardado(false);
      return;
    }

    setErrorGuardado(null);
    setGuardando(true);
    try {
      // De "una lista de filas por día" a la lista plana que espera la API.
      const franjas = semana.flatMap((filas, i) =>
        filas.map((f) => ({ diaSemana: i + 1, horaDesde: f.desde, horaHasta: f.hasta })),
      );
      const guardadas = await guardarMiDisponibilidad(franjas);
      setSemana(armarSemana(guardadas));
      setGuardado(true);
    } catch (e) {
      setErrorGuardado(e instanceof ApiError ? e.message : "No se pudo guardar tu disponibilidad.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Mi disponibilidad"
        descripcion="Tus horarios se repiten todas las semanas. Los dueños solo podrán pedirte turnos dentro de estas franjas, hasta 60 días hacia adelante. No se atiende los domingos ni en feriados, y si ya tenés una solicitud en un día, ese día queda bloqueado."
      />

      <form onSubmit={manejarGuardar} className="space-y-4">
        <div className={`${estilos.tarjeta} divide-y divide-zinc-100`}>
          {semana.map((filas, dia) => (
            <div key={DIAS[dia]} className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[8rem_1fr] sm:p-5">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">{DIAS[dia]}</h2>
                {filas.length === 0 && dia !== 6 && <p className="text-xs text-zinc-400">Sin atención</p>}
              </div>

              <div className="space-y-2">
                {dia === 6 && <p className="text-sm text-zinc-500">No se atiende los domingos.</p>}
                {filas.map((fila) => (
                  <div key={fila.clave} className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      aria-label={`${DIAS[dia]}: hora de inicio`}
                      value={fila.desde}
                      onChange={(e) => cambiarHora(dia, fila.clave, "desde", e.target.value)}
                      className={CLASE_HORA}
                    />
                    <span className="text-sm text-zinc-500">a</span>
                    <input
                      type="time"
                      aria-label={`${DIAS[dia]}: hora de fin`}
                      value={fila.hasta}
                      onChange={(e) => cambiarHora(dia, fila.clave, "hasta", e.target.value)}
                      className={CLASE_HORA}
                    />
                    <button
                      type="button"
                      onClick={() => quitarFranja(dia, fila.clave)}
                      aria-label={`Quitar la franja de ${fila.desde} a ${fila.hasta} del ${DIAS[dia].toLowerCase()}`}
                      className="rounded-lg px-2.5 py-1.5 text-sm text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
                    >
                      Quitar
                    </button>
                  </div>
                ))}

                {dia !== 6 && (
                  <button
                    type="button"
                    onClick={() => agregarFranja(dia)}
                    className="rounded-lg px-2 py-1 text-sm font-medium text-marca-700 transition-colors hover:bg-marca-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
                  >
                    + Agregar franja
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {errorGuardado && <EstadoError mensaje={errorGuardado} />}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={guardando} className={estilos.botonPrimario}>
            {guardando ? "Guardando..." : "Guardar disponibilidad"}
          </button>
          {guardado && (
            <p role="status" className="text-sm font-medium text-marca-800">
              Disponibilidad guardada.
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
