
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, obtenerPaseador } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { Paseador } from "@/lib/tipos";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import Iniciales from "@/components/Iniciales";
import Tarjeta from "@/components/Tarjeta";

export default function PerfilPaseadorPage() {
  const { id } = useParams<{ id: string }>();

  const [paseador, setPaseador] = useState<Paseador | null>(null);
  const [error, setError] = useState<string | null>(null);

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

          {/* Disponibilidad: la completa P1 */}
          <Tarjeta como="section" className="space-y-3 p-6">
            <h2 className="text-lg font-semibold text-zinc-900">
              Disponibilidad
            </h2>

            <p className="text-sm text-zinc-600">
              {paseador.disponible
                ? "Este paseador se encuentra disponible para recibir solicitudes."
                : "Este paseador no se encuentra disponible actualmente."}
            </p>
          </Tarjeta>

          {/* Reseñas: las completa P4 */}
          <Tarjeta como="section" className="space-y-3 p-6">
            <h2 className="text-lg font-semibold text-zinc-900">
              Reseñas
            </h2>

            <p className="text-sm text-zinc-500">
              Próximamente.
            </p>
          </Tarjeta>
        </>
      )}
    </div>
  );
}