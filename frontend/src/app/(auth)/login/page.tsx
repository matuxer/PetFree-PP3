"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, login } from "@/lib/api";
import { guardarSesion } from "@/lib/auth";
import { estilos } from "@/lib/estilos";
import EstadoError from "@/components/EstadoError";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const respuesta = await login({ email, password });
      guardarSesion(respuesta.token, respuesta.usuario);
      router.push("/paseadores");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo iniciar sesión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className={`${estilos.tarjeta} space-y-6 p-6 sm:p-8`}>
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Iniciar sesión</h2>
        <p className="mt-1 text-sm text-zinc-500">Ingresá con tu email y contraseña.</p>
      </div>

      {error && <EstadoError mensaje={error} />}

      <form onSubmit={manejarEnvio} className="space-y-4">
        <div>
          <label htmlFor="email" className={estilos.etiqueta}>
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@ejemplo.com"
            className={estilos.campo}
          />
        </div>

        <div>
          <label htmlFor="password" className={estilos.etiqueta}>
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={estilos.campo}
          />
        </div>

        <button type="submit" disabled={enviando} className={`${estilos.botonPrimario} w-full`}>
          {enviando ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      <p className="border-t border-zinc-100 pt-5 text-center text-sm text-zinc-500">
        ¿No tenés cuenta?{" "}
        <Link href="/registro" className={estilos.enlace}>
          Registrate
        </Link>
      </p>
    </div>
  );
}
