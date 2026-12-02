
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, listarCalificaciones, obtenerDisponibilidad, obtenerPaseador } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import { formatearFecha, formatearPromedio } from "@/lib/formato";
import type { CalificacionesPaseador, FranjaHoraria, Paseador } from "@/lib/tipos";
import Estrellas from "@/components/Estrellas";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import Iniciales from "@/components/Iniciales";
import Tarjeta from "@/components/Tarjeta";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

/** Agrupa las franjas por día: [{ dia: "Lunes", horarios: ["09:00–13:00", ...] }, ...]. */
function agruparPorDia(franjas: FranjaHoraria[]): { dia: string; horarios: string[] }[] {
  return DIAS.map((dia, i) => ({
    dia,
    horarios: franjas
      .filter((f) => f.diaSemana === i + 1)
      .map((f) => `${f.horaDesde.slice(0, 5)}–${f.horaHasta.slice(0, 5)}`),
  })).filter((d) => d.horarios.length > 0);
}

export default function PerfilPaseadorPage() {
  const { id } = useParams<{ id: string }>();

  const [paseador, setPaseador] = useState<Paseador | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [franjas, setFranjas] = useState<FranjaHoraria[] | null>(null);
  const [resenias, setResenias] = useState<CalificacionesPaseador | null>(null);

  useEffect(() => {
    let vigente = true;

    obtenerPaseador(Number(id))
      .then((datos) => {
        if (vigente) setPaseador(datos);
      })
      .catch((e) => {
        if (vigente) {
          setError(
            e instanceof ApiError
              ? e.message
              : "No se pudo cargar el perfil."
          );
        }
      });

    return () => {
      vigente = false;
    };
  }, [id]);

  // La disponibilidad y las reseñas se piden con el id de USUARIO del paseador, no con el del perfil.
  const usuarioId = paseador?.usuarioId;
  useEffect(() => {
    if (usuarioId === undefined) return;
    let vigente = true;
    obtenerDisponibilidad(usuarioId)
      .then((datos) => {
        if (vigente) setFranjas(datos);
      })
      .catch(() => {
        if (vigente) setFranjas([]);
      });
    listarCalificaciones(usuarioId)
      .then((datos) => {
        if (vigente) setResenias(datos);
      })
      .catch(() => {
        if (vigente) setResenias({ paseadorId: usuarioId, promedio: 0, cantidad: 0, calificaciones: [] });
      });
    return () => {
      vigente = false;
    };
  }, [usuarioId]);

  const cargando = paseador === null && error === null;

  return (
    <div className="space-y-6">
      <Link href="/paseadores" className={estilos.enlace}>
        ← Volver a paseadores
      </Link>

      {cargando && <EstadoCarga mensaje="Cargando perfil..." />}

      {error && <EstadoError mensaje={error} />}

      {paseador && (
        <>
          {/* Datos principales del paseador */}
          <Tarjeta como="article" className="space-y-5 p-6">
            <div className="flex items-center gap-4">
              <Iniciales
                texto={`${paseador.nombre} ${paseador.apellido}`}
              />

              <div className="min-w-0">
                <h1 className="text-2xl font-bold text-zinc-900">
                  {paseador.nombre} {paseador.apellido}
                </h1>

                <p className="text-sm text-zinc-500">
                  {paseador.experienciaAnios === 0
                    ? "Sin experiencia previa"
                    : paseador.experienciaAnios === 1
                      ? "1 año de experiencia"
                      : `${paseador.experienciaAnios} años de experiencia`}
                </p>
              </div>
            </div>

            <div>
              <h2 className="mb-2 font-semibold text-zinc-900">
                Sobre mí
              </h2>

              <p className="whitespace-pre-line text-sm text-zinc-700">
                {paseador.descripcion || "Sin descripción."}
              </p>
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-500">Zona de trabajo</dt>
                <dd className="font-medium text-zinc-900">
                  {paseador.departamentoOperativoNombre}
                </dd>
              </div>

              {paseador.telefono && (
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Teléfono</dt>
                  <dd className="font-medium text-zinc-900">
                    {paseador.telefono}
                  </dd>
                </div>
              )}
            </dl>
          </Tarjeta>

          {/* Disponibilidad semanal (calendario de P1) */}
          <Tarjeta como="section" className="space-y-3 p-6">
            <h2 className="text-lg font-semibold text-zinc-900">
              Disponibilidad
            </h2>

            {!paseador.disponible ? (
              <p className="text-sm text-zinc-600">Este paseador no está recibiendo solicitudes por ahora.</p>
            ) : franjas === null ? (
              <p className="text-sm text-zinc-500">Cargando horarios...</p>
            ) : franjas.length === 0 ? (
              <p className="text-sm text-zinc-500">Todavía no cargó horarios.</p>
            ) : (
              <dl className="space-y-1.5 text-sm">
                {agruparPorDia(franjas).map(({ dia, horarios }) => (
                  <div key={dia} className="flex justify-between gap-3">
                    <dt className="text-zinc-500">{dia}</dt>
                    <dd className="text-right font-medium text-zinc-900">{horarios.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Tarjeta>

          {/* Reseñas (calificaciones de P4) */}
          <Tarjeta como="section" className="space-y-4 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900">
                Reseñas
              </h2>
              {resenias && resenias.cantidad > 0 && (
                <p className="flex items-center gap-1.5 text-sm text-zinc-700">
                  <Estrellas valor={resenias.promedio} />
                  <span>
                    {formatearPromedio(resenias.promedio)} ({resenias.cantidad}{" "}
                    {resenias.cantidad === 1 ? "reseña" : "reseñas"})
                  </span>
                </p>
              )}
            </div>

            {resenias === null ? (
              <p className="text-sm text-zinc-500">Cargando reseñas...</p>
            ) : resenias.cantidad === 0 ? (
              <p className="text-sm text-zinc-500">Todavía no tiene reseñas.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {resenias.calificaciones.map((c) => (
                  <li key={c.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Estrellas valor={c.puntaje} />
                      <span className="text-xs text-zinc-500">{formatearFecha(c.createdAt)}</span>
                    </div>
                    {c.comentario && <p className="whitespace-pre-line text-sm text-zinc-700">{c.comentario}</p>}
                    <p className="text-xs text-zinc-500">{c.duenoNombre}</p>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </>
      )}
    </div>
  );
}