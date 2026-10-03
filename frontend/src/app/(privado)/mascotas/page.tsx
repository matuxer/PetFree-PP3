"use client";

import { useEffect, useState } from "react";
import { ApiError, crearMascota, actualizarMascota, eliminarMascota, listarMascotas } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { CrearMascotaRequest, Mascota } from "@/lib/tipos";
import EncabezadoPagina from "@/components/EncabezadoPagina";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import EstadoVacio from "@/components/EstadoVacio";
import TarjetaMascota from "@/components/TarjetaMascota";
import FormularioMascota from "@/components/FormularioMascota";

type ModoFormulario = { tipo: "cerrado" } | { tipo: "crear" } | { tipo: "editar"; mascota: Mascota };

export default function MascotasPage() {
  const [mascotas, setMascotas] = useState<Mascota[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const [modo, setModo] = useState<ModoFormulario>({ tipo: "cerrado" });
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Carga inicial: el estado por defecto ya arranca en "cargando", acá solo se resuelve.
  useEffect(() => {
    let vigente = true;
    listarMascotas()
      .then((datos) => {
        if (vigente) setMascotas(datos);
      })
      .catch((e) => {
        if (vigente) setError(e instanceof ApiError ? e.message : "No se pudieron cargar las mascotas.");
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, []);

  // Recarga manual tras crear, editar o eliminar: se dispara desde manejadores de eventos, no desde un efecto.
  function recargarMascotas() {
    setCargando(true);
    setError(null);
    listarMascotas()
      .then(setMascotas)
      .catch((e) => setError(e instanceof ApiError ? e.message : "No se pudieron cargar las mascotas."))
      .finally(() => setCargando(false));
  }

  async function manejarGuardar(datos: CrearMascotaRequest) {
    setErrorFormulario(null);
    setErrorEliminar(null);
    setEnviando(true);
    try {
      if (modo.tipo === "editar") {
        await actualizarMascota(modo.mascota.id, datos);
      } else {
        await crearMascota(datos);
      }
      setModo({ tipo: "cerrado" });
      recargarMascotas();
    } catch (e) {
      setErrorFormulario(e instanceof ApiError ? e.message : "No se pudo guardar la mascota.");
    } finally {
      setEnviando(false);
    }
  }

  async function manejarEliminar(mascota: Mascota) {
    if (!confirm(`¿Eliminar a ${mascota.nombre}?`)) return;
    setErrorEliminar(null);
    try {
      await eliminarMascota(mascota.id);
      recargarMascotas();
    } catch (e) {
      setErrorEliminar(e instanceof ApiError ? e.message : "No se pudo eliminar la mascota.");
    }
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo="Mis mascotas" descripcion="Las mascotas que podés anotar en un servicio.">
        {modo.tipo === "cerrado" && (
          <button type="button" onClick={() => setModo({ tipo: "crear" })} className={estilos.botonPrimario}>
            Agregar mascota
          </button>
        )}
      </EncabezadoPagina>

      {modo.tipo !== "cerrado" && (
        <div className="space-y-2">
          {errorFormulario && <EstadoError mensaje={errorFormulario} />}
          <FormularioMascota
            key={modo.tipo === "editar" ? modo.mascota.id : "nueva"}
            mascota={modo.tipo === "editar" ? modo.mascota : undefined}
            enviando={enviando}
            onGuardar={manejarGuardar}
            onCancelar={() => {
              setErrorFormulario(null);
              setModo({ tipo: "cerrado" });
            }}
          />
        </div>
      )}

      {errorEliminar && <EstadoError mensaje={errorEliminar} />}

      {cargando && <EstadoCarga mensaje="Cargando mascotas..." />}

      {!cargando && error && <EstadoError mensaje={error} />}

      {!cargando && !error && mascotas !== null && (
        mascotas.length === 0 ? (
          <EstadoVacio mensaje="Todavía no cargaste ninguna mascota.">
            {modo.tipo === "cerrado" && (
              <button type="button" onClick={() => setModo({ tipo: "crear" })} className={estilos.botonSecundario}>
                Agregar la primera
              </button>
            )}
          </EstadoVacio>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mascotas.map((mascota) => (
              <TarjetaMascota
                key={mascota.id}
                mascota={mascota}
                onEditar={() => {
                  setErrorFormulario(null);
                  setModo({ tipo: "editar", mascota });
                }}
                onEliminar={() => manejarEliminar(mascota)}
              />
            ))}
          </div>
        )
      )}
    </div>
  );
}
