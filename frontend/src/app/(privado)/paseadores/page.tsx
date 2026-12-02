"use client";

import { useEffect, useState } from "react";
import { ApiError, listarDepartamentos, listarPaseadores, listarTiposServicio } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { Departamento, Paseador, TipoServicio } from "@/lib/tipos";
import EncabezadoPagina from "@/components/EncabezadoPagina";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import EstadoVacio from "@/components/EstadoVacio";
import FichaPaseador from "@/components/FichaPaseador";
import Campo from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";

interface ResultadoPaseadores {
  departamentoId: number | null;
  contenido: Paseador[] | null;
  error: string | null;
}

export default function PaseadoresPage() {
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [tiposServicio, setTiposServicio] = useState<TipoServicio[]>([]);
  const [departamentoId, setDepartamentoId] = useState<number | null>(null);

  const [errorFiltros, setErrorFiltros] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoPaseadores | null>(null);

  // Departamentos y tipos de servicio: se cargan una sola vez.
  useEffect(() => {
    Promise.all([listarDepartamentos(), listarTiposServicio()])
      .then(([listaDepartamentos, tipos]) => {
        setDepartamentos(listaDepartamentos);
        setTiposServicio(tipos);
      })
      .catch((e) => {
        setErrorFiltros(e instanceof ApiError ? e.message : "No se pudieron cargar los filtros.");
      });
  }, []);

  // Paseadores: se recargan cada vez que cambia el departamento elegido.
  useEffect(() => {
    let vigente = true;
    listarPaseadores(departamentoId)
      .then((lista) => {
        if (vigente) setResultado({ departamentoId, contenido: lista, error: null });
      })
      .catch((e) => {
        if (vigente) {
          setResultado({
            departamentoId,
            contenido: null,
            error: e instanceof ApiError ? e.message : "No se pudieron cargar los paseadores.",
          });
        }
      });
    return () => {
      vigente = false;
    };
  }, [departamentoId]);

  // El resultado guardado corresponde al departamento vigente recién cuando coincide con la última búsqueda.
  const cargandoPaseadores = resultado === null || resultado.departamentoId !== departamentoId;
  const errorPaseadores = cargandoPaseadores ? null : resultado.error;
  const paseadores = cargandoPaseadores ? null : resultado.contenido;

  const nombreDepartamento = departamentos.find((d) => d.id === departamentoId)?.nombre;

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Buscar paseadores"
        descripcion="Elegí un departamento para ver quién ofrece servicios en esa zona."
      />

      {errorFiltros && <EstadoError mensaje={errorFiltros} />}

      <Tarjeta className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="sm:w-72">
          <Campo id="departamento" etiqueta="Departamento">
            <select
              id="departamento"
              value={departamentoId ?? ""}
              onChange={(e) => setDepartamentoId(e.target.value ? Number(e.target.value) : null)}
              className={estilos.campo}
            >
              <option value="">Todos los departamentos</option>
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </Campo>
        </div>

        {tiposServicio.length > 0 && (
          <p className="text-sm text-zinc-500">
            Servicios: {tiposServicio.map((tipo) => tipo.nombre).join(" · ")}
          </p>
        )}
      </Tarjeta>

      {cargandoPaseadores && <EstadoCarga mensaje="Buscando paseadores..." />}

      {!cargandoPaseadores && errorPaseadores && <EstadoError mensaje={errorPaseadores} />}

      {!cargandoPaseadores && !errorPaseadores && paseadores !== null && (
        paseadores.length === 0 ? (
          <EstadoVacio
            mensaje={
              nombreDepartamento
                ? `Todavía no hay paseadores disponibles en ${nombreDepartamento}.`
                : "Todavía no hay paseadores disponibles."
            }
          />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-zinc-500">
              {paseadores.length === 1 ? "1 paseador disponible" : `${paseadores.length} paseadores disponibles`}
              {nombreDepartamento ? ` en ${nombreDepartamento}` : ""}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paseadores.map((paseador) => (
                <FichaPaseador key={paseador.id} paseador={paseador} />
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
}