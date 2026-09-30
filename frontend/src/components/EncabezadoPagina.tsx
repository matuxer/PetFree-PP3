interface Props {
  titulo: string;
  descripcion?: string;
  children?: React.ReactNode;
}

/** Título de cada pantalla, con una acción opcional a la derecha (por ejemplo, un botón). */
export default function EncabezadoPagina({ titulo, descripcion, children }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-zinc-500">{descripcion}</p>}
      </div>
      {children}
    </div>
  );
}
