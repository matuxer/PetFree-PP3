"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, login, reenviarVerificacion } from "@/lib/api";
import { guardarSesion } from "@/lib/auth";
import { estilos } from "@/lib/estilos";
import EstadoError from "@/components/EstadoError";
import Boton from "@/components/Boton";
import Campo from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // El backend avisó que el mail no está verificado: se ofrece mandar un link nuevo.
  const [sinVerificar, setSinVerificar] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [avisoReenvio, setAvisoReenvio] = useState<string | null>(null);

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    setSinVerificar(false);
    setAvisoReenvio(null);
    setEnviando(true);
    try {
      const respuesta = await login({ email, password });
      guardarSesion(respuesta.token, respuesta.usuario);
      router.push("/paseadores");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo iniciar sesión.");
      setSinVerificar(e instanceof ApiError && e.codigo === "EMAIL_NO_VERIFICADO");
    } finally {
      setEnviando(false);
    }
  }

  async function manejarReenvio() {
    setReenviando(true);
    try {
      const respuesta = await reenviarVerificacion(email);
      setAvisoReenvio(respuesta.mensaje);
    } catch (e) {
      setAvisoReenvio(e instanceof ApiError ? e.message : "No se pudo reenviar el mail.");
    } finally {
      setReenviando(false);
    }
  }

  return (
    <Tarjeta className="space-y-6 p-6 sm:p-8">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Iniciar sesión</h2>
        <p className="mt-1 text-sm text-zinc-500">Ingresá con tu email y contraseña.</p>
      </div>

      {error && <EstadoError mensaje={error} />}

      {sinVerificar && (
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          <p>¿No te llegó el mail o se venció el link?</p>
          <Boton type="button" variante="secundario" disabled={reenviando} onClick={manejarReenvio}>
            {reenviando ? "Enviando..." : "Reenviar mail"}
          </Boton>
          {avisoReenvio && <p role="status">{avisoReenvio}</p>}
        </div>
      )}

      <form onSubmit={manejarEnvio} className="space-y-4">
        <Campo id="email" etiqueta="Email">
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
        </Campo>

        <Campo id="password" etiqueta="Contraseña">
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={estilos.campo}
          />
        </Campo>

        <Boton type="submit" disabled={enviando} className="w-full">
          {enviando ? "Ingresando..." : "Ingresar"}
        </Boton>
      </form>

      <p className="border-t border-zinc-100 pt-5 text-center text-sm text-zinc-500">
        ¿No tenés cuenta?{" "}
        <Link href="/registro" className={estilos.enlace}>
          Registrate
        </Link>
      </p>
    </Tarjeta>
  );
}
