interface Props {
  mensaje?: string;
}

export default function EstadoCarga({ mensaje = "Cargando..." }: Props) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-zinc-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-marca-700" />
      {mensaje}
    </div>
  );
}
