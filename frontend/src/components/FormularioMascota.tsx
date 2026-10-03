"use client";

import { useState, type FormEvent } from "react";
import { estilos } from "@/lib/estilos";
import type { CrearMascotaRequest, Especie, Mascota } from "@/lib/tipos";

const OPCIONES_ESPECIE: { valor: Especie; etiqueta: string }[] = [
  { valor: "PERRO", etiqueta: "Perro" },
  { valor: "GATO", etiqueta: "Gato" },
  { valor: "OTRO", etiqueta: "Otro" },
];

interface Props {
  mascota?: Mascota;
  enviando: boolean;
  onGuardar: (datos: CrearMascotaRequest) => void;
  onCancelar: () => void;
}

export default function FormularioMascota({ mascota, enviando, onGuardar, onCancelar }: Props) {
  const [nombre, setNombre] = useState(mascota?.nombre ?? "");
  const [especie, setEspecie] = useState<Especie>(mascota?.especie ?? "PERRO");
  const [raza, setRaza] = useState(mascota?.raza ?? "");
  const [edadAnios, setEdadAnios] = useState(mascota?.edadAnios?.toString() ?? "");
  const [observaciones, setObservaciones] = useState(mascota?.observaciones ?? "");

  function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    onGuardar({
      nombre,
      especie,
      raza: raza.trim() || undefined,
      edadAnios: edadAnios.trim() ? Number(edadAnios) : undefined,
      observaciones: observaciones.trim() || undefined,
    });
  }

  return (
    <form
      onSubmit={manejarEnvio}
      className={`${estilos.tarjeta} space-y-4 p-5`}
    >
      <h3 className="font-semibold text-zinc-900">
        {mascota ? "Editar mascota" : "Nueva mascota"}
      </h3>

      <div>
        <label htmlFor="nombre" className={estilos.etiqueta}>
          Nombre
        </label>
        <input
          id="nombre"
          type="text"
          required
          maxLength={80}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className={estilos.campo}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="especie" className={estilos.etiqueta}>
            Especie
          </label>
          <select
            id="especie"
            value={especie}
            onChange={(e) => setEspecie(e.target.value as Especie)}
            className={estilos.campo}
          >
            {OPCIONES_ESPECIE.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="edad" className={estilos.etiqueta}>
            Edad en años <span className="font-normal text-zinc-400">(opcional)</span>
          </label>
          <input
            id="edad"
            type="number"
            min={0}
            value={edadAnios}
            onChange={(e) => setEdadAnios(e.target.value)}
            className={estilos.campo}
          />
        </div>
      </div>

      <div>
        <label htmlFor="raza" className={estilos.etiqueta}>
          Raza <span className="font-normal text-zinc-400">(opcional)</span>
        </label>
        <input
          id="raza"
          type="text"
          maxLength={80}
          value={raza}
          onChange={(e) => setRaza(e.target.value)}
          className={estilos.campo}
        />
      </div>

      <div>
        <label htmlFor="observaciones" className={estilos.etiqueta}>
          Observaciones <span className="font-normal text-zinc-400">(opcional)</span>
        </label>
        <textarea
          id="observaciones"
          maxLength={1000}
          rows={3}
          placeholder="Cuidados especiales, carácter, alergias..."
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          className={estilos.campo}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
        <button
          type="button"
          onClick={onCancelar}
          className={estilos.botonSecundario}
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className={estilos.botonPrimario}
        >
          {enviando ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  );
}
