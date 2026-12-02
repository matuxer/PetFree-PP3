"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Rol, Usuario } from "@/lib/tipos";
import Logo from "./Logo";

const NOMBRE_ROL: Record<Rol, string> = {
  DUENO: "Dueño",
  PASEADOR: "Paseador",
  ADMIN: "Administrador",
};

interface Props {
  usuario: Usuario;
  onCerrarSesion: () => void;
}

export default function Navbar({ usuario, onCerrarSesion }: Props) {
  const pathname = usePathname();

  const enlaces = [
    { href: "/paseadores", etiqueta: "Paseadores" },
    ...(usuario.rol === "DUENO" ? [{ href: "/mascotas", etiqueta: "Mis mascotas" }] : []),
    ...(usuario.rol === "PASEADOR" ? [{ href: "/disponibilidad", etiqueta: "Mi disponibilidad" }] : []),
    ...(usuario.rol !== "ADMIN" ? [{ href: "/solicitudes", etiqueta: "Solicitudes" }] : []),
  ];

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/paseadores" className="mr-auto sm:mr-0">
          <Logo />
        </Link>

        <nav className="order-last -mx-1 flex w-full gap-1 overflow-x-auto text-sm sm:order-none sm:mx-0 sm:w-auto">
          {enlaces.map((enlace) => {
            const activo = pathname === enlace.href || pathname.startsWith(`${enlace.href}/`);
            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  activo ? "bg-marca-50 text-marca-800" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {enlace.etiqueta}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:ml-auto">
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-sm font-medium text-zinc-900">
              {usuario.nombre} {usuario.apellido}
            </p>
            <p className="text-xs text-zinc-500">{NOMBRE_ROL[usuario.rol]}</p>
          </div>
          <button
            type="button"
            onClick={onCerrarSesion}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}
