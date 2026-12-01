"use client";

import { useState, type FormEvent } from "react";
import { estilos } from "@/lib/estilos";
import type { CrearMascotaRequest, Especie, Mascota } from "@/lib/tipos";
import Boton from "@/components/Boton";
import Campo from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";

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

interface ErroresFormulario {
  nombre?: string;
  raza?: string;
  edadAnios?: string;
  observaciones?: string;
}

export default function FormularioMascota({ mascota, enviando, onGuardar, onCancelar }: Props) {
  const [nombre, setNombre] = useState(mascota?.nombre ?? "");
  const [especie, setEspecie] = useState<Especie>(mascota?.especie ?? "PERRO");
  const [raza, setRaza] = useState(mascota?.raza ?? "");
  const [edadAnios, setEdadAnios] = useState(mascota?.edadAnios?.toString() ?? "");
  const [observaciones, setObservaciones] = useState(mascota?.observaciones ?? "");

  const [errores, setErrores] = useState<ErroresFormulario>({});


  function validarFormulario(): boolean {
    const nuevosErrores: ErroresFormulario = {};
    
    if (!nombre.trim()) {
      nuevosErrores.nombre = "El nombre es obligatorio.";
    } else if (nombre.length > 80) {
      nuevosErrores.nombre = "El nombre no puede superar los 80 caracteres.";
    }

    if (raza.length > 80) {
      nuevosErrores.raza = "La raza no puede superar los 80 caracteres.";
    }

    if (edadAnios.trim()) {
      const edad = Number(edadAnios);
      if (!Number.isInteger(edad)) {
        nuevosErrores.edadAnios = "La edad tiene que ser un número entero.";
      } else if (edad < 0) {
        nuevosErrores.edadAnios = "La edad no puede ser negativa.";
      }
    }

    if (observaciones.length > 1000) {
      nuevosErrores.observaciones =
        "Las observaciones no pueden superar los 1000 caracteres.";
    }
    
    setErrores(nuevosErrores);
    
    return Object.keys(nuevosErrores).length === 0;
  }

  function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();

    if (!validarFormulario()) return;

    onGuardar({
      nombre: nombre.trim(),
      especie,
      raza: raza.trim() || undefined,
      edadAnios: edadAnios.trim() ? Number(edadAnios) : undefined,
      observaciones: observaciones.trim() || undefined,
    });
  }

  return (
    <Tarjeta>
      <form onSubmit={manejarEnvio} noValidate className="space-y-4 p-5">
        <h3 className="font-semibold text-zinc-900">
          {mascota ? "Editar mascota" : "Nueva mascota"}
        </h3>
        
        <Campo id="nombre" etiqueta="Nombre" error={errores.nombre}>
          <input
          id="nombre"
          type="text"
          required
          maxLength={80}
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setErrores((actuales) => ({ ...actuales, nombre: undefined }));
          }}
          aria-invalid={!!errores.nombre}
          aria-describedby={errores.nombre ? "nombre-error" : undefined}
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

          <Campo id="edad" etiqueta="Edad en años" opcional error={errores.edadAnios}>
            <input
              id="edad"
              type="number"
              min={0}
              value={edadAnios}
              onChange={(e) => {
                setEdadAnios(e.target.value);
                setErrores((actuales) => ({...actuales, edadAnios: undefined}));
              }}
              aria-invalid={!!errores.edadAnios}
              aria-describedby={errores.edadAnios ? "edad-error" : undefined}
              className={estilos.campo}
            />
          </Campo>
        </div>

        <Campo id="raza" etiqueta="Raza" opcional error={errores.raza}>
          <input
            id="raza"
            type="text"
            maxLength={80}
            value={raza}
            onChange={(e) => {
              setRaza(e.target.value);
              setErrores((actuales) => ({...actuales, raza: undefined}));
            }}
            aria-invalid={!!errores.raza}
            aria-describedby={errores.raza ? "raza-error" : undefined}
            className={estilos.campo}
          />
        </Campo>

        <Campo id="observaciones" etiqueta="Observaciones" opcional error={errores.observaciones}>
          <textarea
            id="observaciones"
            maxLength={1000}
            rows={3}
            placeholder="Cuidados especiales, carácter, alergias..."
            value={observaciones}
            onChange={(e) => {
              setObservaciones(e.target.value);
              setErrores((actuales) => ({...actuales, observaciones: undefined}));
            }}
            aria-invalid={!!errores.observaciones}
            aria-describedby={errores.observaciones ? "observaciones-error" : undefined}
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