import { estilos } from "@/lib/estilos";
import type { Mascota } from "@/lib/tipos";
import Iniciales from "./Iniciales";

const NOMBRE_ESPECIE: Record<Mascota["especie"], string> = {
  PERRO: "Perro",
  GATO: "Gato",
  OTRO: "Otro",
};

interface Props {
  mascota: Mascota;
  onEditar: () => void;
  onEliminar: () => void;
}

export default function TarjetaMascota({ mascota, onEditar, onEliminar }: Props) {
  const detalles: string[] = [NOMBRE_ESPECIE[mascota.especie]];
  if (mascota.raza) detalles.push(mascota.raza);
  if (mascota.edadAnios !== null) detalles.push(mascota.edadAnios === 1 ? "1 año" : `${mascota.edadAnios} años`);

  return (
    <article className={`${estilos.tarjeta} flex flex-col p-5`}>
      <div className="flex items-center gap-3">
        <Iniciales texto={mascota.nombre} />
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-zinc-900">{mascota.nombre}</h3>
          <p className="text-sm text-zinc-500">{detalles.join(" · ")}</p>
        </div>
      </div>

      {mascota.observaciones && (
        <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700">{mascota.observaciones}</p>
      )}

      <div className="mt-auto flex gap-2 pt-5">
        <button type="button" onClick={onEditar} className={`${estilos.botonSecundario} flex-1`}>
          Editar
        </button>
        <button type="button" onClick={onEliminar} className={`${estilos.botonPeligro} flex-1`}>
          Eliminar
        </button>
      </div>
    </article>
  );
}
