"use client";

import { useState, type FormEvent } from "react";
import { estilos } from "@/lib/estilos";
import type { CrearMascotaRequest, Especie, Mascota } from "@/lib/tipos";
import Boton from "@/components/Boton";
import Campo from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta"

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
    <Tarjeta>
      <form onSubmit={manejarEnvio} className="space-y-4 p-5">
        <h3 className="font-semibold text-zinc-900">
          {mascota ? "Editar mascota" : "Nueva mascota"}
        </h3>
        
        <Campo id="nombre" etiqueta="Nombre">
          <input
          id="nombre"
          type="text"
          required
          maxLength={80}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className={estilos.campo}
          />
        </Campo>
        
        <div className="grid grid-cols-2 gap-3">
          <Campo id="especie" etiqueta="Especie">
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
          </Campo>

          <Campo id="edad" etiqueta="Edad en años" opcional>
            <input
              id="edad"
              type="number"
              min={0}
              value={edadAnios}
              onChange={(e) => setEdadAnios(e.target.value)}
              className={estilos.campo}
            />
          </Campo>
        </div>

        <Campo id="raza" etiqueta="Raza" opcional>
          <input
            id="raza"
            type="text"
            maxLength={80}
            value={raza}
            onChange={(e) => setRaza(e.target.value)}
            className={estilos.campo}
          />
        </Campo>

        <Campo id="observaciones" etiqueta="Observaciones" opcional>
          <textarea
            id="observaciones"
            maxLength={1000}
            rows={3}
            placeholder="Cuidados especiales, carácter, alergias..."
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            className={estilos.campo}
          />
        </Campo>

        <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
          <Boton variante="secundario" onClick={onCancelar}>Cancelar</Boton>
          <Boton type="submit" disabled={enviando}>
            {enviando ? "Guardando..." : "Guardar"}
          </Boton>
        </div>
      </form>
    </Tarjeta>
  );
}