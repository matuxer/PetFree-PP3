"use client";

import { useState, type FormEvent } from "react";
import { ApiError, calificarSolicitud } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { Solicitud } from "@/lib/tipos";
import Boton from "./Boton";
import Campo from "./Campo";
import Estrellas from "./Estrellas";

const MAXIMO_COMENTARIO = 500;

interface Props {
  solicitud: Solicitud;
  onCalificada: () => void;
  onCancelar: () => void;
}

/** Formulario para que el dueño califique un servicio finalizado: estrellas y un comentario opcional. */
export default function FormularioCalificacion({ solicitud, onCalificada, onCancelar }: Props) {
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    if (puntaje === 0) {
      setError("Elegí de 1 a 5 estrellas.");
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await calificarSolicitud(solicitud.id, { puntaje, comentario: comentario.trim() || undefined });
      onCalificada();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo guardar la calificación.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-4">
      <p className="text-sm text-zinc-600">
        ¿Cómo fue el servicio de <strong>{solicitud.paseadorNombre}</strong> con{" "}
        <strong>{solicitud.mascotaNombre}</strong>?
      </p>

      <Estrellas valor={puntaje} onCambiar={setPuntaje} />

      <Campo
        id="comentario"
        etiqueta="Comentario"
        opcional
        ayuda={`${comentario.length}/${MAXIMO_COMENTARIO} caracteres`}
        error={error ?? undefined}
      >
        <textarea
          id="comentario"
          rows={3}
          maxLength={MAXIMO_COMENTARIO}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "comentario-error" : undefined}
          className={estilos.campo}
        />
      </Campo>

      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={onCancelar}>
          Volver
        </Boton>
        <Boton type="submit" disabled={enviando}>
          {enviando ? "Enviando..." : "Enviar calificación"}
        </Boton>
      </div>
    </form>
  );
}
