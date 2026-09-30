interface Props {
  texto: string;
}

/** Círculo con las iniciales de un nombre, para identificar personas y mascotas sin usar fotos. */
export default function Iniciales({ texto }: Props) {
  const palabras = texto.trim().split(/\s+/);
  let iniciales = "";
  for (const palabra of palabras.slice(0, 2)) {
    iniciales += palabra.charAt(0).toUpperCase();
  }

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-600">
      {iniciales}
    </span>
  );
}
