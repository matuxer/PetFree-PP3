"use client";

import Link from "next/link";
import { useUsuarioActual } from "@/hooks/useUsuarioActual";
import type { Paseador } from "@/lib/tipos";
import { formatearPromedio } from "@/lib/formato";
import Estrellas from "./Estrellas";
import Iniciales from "./Iniciales";
import { clasesBoton } from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";

interface Props {
  paseador: Paseador;
}

export default function FichaPaseador({ paseador }: Props) {
  const usuario = useUsuarioActual();
  const nombreCompleto = `${paseador.nombre} ${paseador.apellido}`;

  const parametrosSolicitud = new URLSearchParams({
    paseadorId: String(paseador.usuarioId),
    nombre: paseador.nombre,
    apellido: paseador.apellido,
  });

  return (
    <Tarjeta como="article" className="flex flex-col p-5">
      <div className="flex items-center gap-3">
        <Iniciales texto={nombreCompleto} />
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-zinc-900">
            <Link
              href={`/paseadores/${paseador.id}`}
              className="hover:underline"
            >
              {nombreCompleto}
            </Link>
          </h3>
          <p className="text-sm text-zinc-500">
            {paseador.experienciaAnios === 0
            ? "Sin experiencia previa"
            : paseador.experienciaAnios === 1
            ? "1 año de experiencia"
            : `${paseador.experienciaAnios} años de experiencia`}
          </p>
          {paseador.cantidadCalificaciones > 0 ? (
            <p className="flex items-center gap-1.5 text-sm text-zinc-700">
              <Estrellas valor={paseador.promedioCalificaciones} />
              <span>
                {formatearPromedio(paseador.promedioCalificaciones)} ({paseador.cantidadCalificaciones}{" "}
                {paseador.cantidadCalificaciones === 1 ? "reseña" : "reseñas"})
              </span>
            </p>
          ) : (
            <p className="text-sm text-zinc-400">Sin reseñas todavía</p>
          )}
        </div>
      </div>
      
      <p className="mt-4 line-clamp-3 text-sm text-zinc-700">
        {paseador.descripcion ?? <span className="text-zinc-400">Sin descripción.</span>}
      </p>
      
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-zinc-500">Zona</dt>
          <dd className="font-medium text-zinc-900">{paseador.departamentoOperativoNombre}</dd>
        </div>
        {paseador.telefono && (
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500">Teléfono</dt>
            <dd className="font-medium text-zinc-900">{paseador.telefono}</dd>
          </div>
        )}
      </dl>
      
      {usuario.rol === "DUENO" && (
        <div className="mt-auto pt-5">
          <Link href={`/solicitudes/nueva?${parametrosSolicitud.toString()}`} className={clasesBoton("primario", "w-full")}>
          Solicitar servicio
          </Link>
        </div>
      )}
    </Tarjeta>
  );
}