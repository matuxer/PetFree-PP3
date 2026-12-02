import { estilos } from "@/lib/estilos";
import type { ButtonHTMLAttributes } from "react";

type Variante = "primario" | "secundario" | "peligro";

const clasesPorVariante: Record<Variante, string> = {
  primario: estilos.botonPrimario,
  secundario: estilos.botonSecundario,
  peligro: estilos.botonPeligro,
};

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
}

export function clasesBoton(variante: Variante = "primario", extra = ""): string {
  return `${clasesPorVariante[variante]} ${extra}`.trim();
}

export default function Boton({
  variante = "primario",
  className = "",
  type = "button",
  ...props
}: BotonProps) {
  return <button type={type} className={clasesBoton(variante, className)} {...props} />;
}