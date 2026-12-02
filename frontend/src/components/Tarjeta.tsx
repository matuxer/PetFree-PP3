import { estilos } from "@/lib/estilos";
import type { ReactNode } from "react";

interface TarjetaProps {
  como?: "div" | "article" | "aside" | "section";
  className?: string;
  children: ReactNode;
}

export default function Tarjeta({
  como = "div",
  className = "",
  children,
}: TarjetaProps) {
  const Elemento = como;

  return (
    <Elemento className={`${estilos.tarjeta} ${className}`.trim()}>
      {children}
    </Elemento>
  );
} 
