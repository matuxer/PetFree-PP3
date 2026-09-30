interface Props {
  mensaje: string;
  children?: React.ReactNode;
}

export default function EstadoVacio({ mensaje, children }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-12 text-center">
      <p className="text-sm text-zinc-500">{mensaje}</p>
      {children}
    </div>
  );
}
