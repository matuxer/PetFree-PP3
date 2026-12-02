import { estilos } from "@/lib/estilos";
import type { ReactNode } from "react";

interface CampoProps {
  id: string;
  etiqueta: string;
  opcional?: boolean;
  ayuda?: string;
  error?: string;
  children: ReactNode;
}

export default function Campo({ id, etiqueta, opcional, ayuda, error, children }: CampoProps) {
  return (
    <div>
      <label htmlFor={id} className={estilos.etiqueta}>
        {etiqueta}
        {opcional && <span className="font-normal text-zinc-400"> (opcional)</span>}
      </label>

      {children}

      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}

      {!error && ayuda && <p className={estilos.ayuda}>{ayuda}</p>}
    </div>
  );
}