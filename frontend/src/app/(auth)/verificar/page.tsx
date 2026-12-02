"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ApiError, verificarEmail } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import Tarjeta from "@/components/Tarjeta";

type Resultado = { ok: true; mensaje: string } | { ok: false; mensaje: string };

/** Página a la que lleva el link del mail: /verificar?token=... */
function VerificarEmail() {
  const token = useSearchParams().get("token");
  const [resultado, setResultado] = useState<Resultado | null>(
    token ? null : { ok: false, mensaje: "El link de verificación no es válido." },
  );

  // En desarrollo React (StrictMode) ejecuta los efectos dos veces. El token sirve una sola vez:
  // la segunda llamada respondería "ya fue usado" y taparía el éxito. Con esta marca se llama una vez.
  const yaPedido = useRef(false);

  useEffect(() => {
    if (!token || yaPedido.current) return;
    yaPedido.current = true;
    verificarEmail(token)
      .then((respuesta) => setResultado({ ok: true, mensaje: respuesta.mensaje }))
      .catch((e) =>
        setResultado({ ok: false, mensaje: e instanceof ApiError ? e.message : "No se pudo verificar el mail." }),
      );
  }, [token]);

  if (!resultado) {
    return <EstadoCarga mensaje="Verificando tu mail..." />;
  }

  return (
    <Tarjeta className="space-y-4 p-6 text-center sm:p-8">
      <h2 className="text-lg font-semibold text-zinc-900">
        {resultado.ok ? "Cuenta verificada" : "No pudimos verificar tu mail"}
      </h2>
      {resultado.ok ? (
        <p role="status" className="text-sm text-zinc-600">
          {resultado.mensaje}
        </p>
      ) : (
        <>
          <EstadoError mensaje={resultado.mensaje} />
          <p className="text-sm text-zinc-500">Desde el inicio de sesión podés pedir que te mandemos un link nuevo.</p>
        </>
      )}
      <Link href="/login" className={estilos.enlace}>
        Ir a iniciar sesión
      </Link>
    </Tarjeta>
  );
}

export default function VerificarPage() {
  // useSearchParams necesita un Suspense alrededor para que Next pueda generar la página.
  return (
    <Suspense fallback={<EstadoCarga mensaje="Verificando tu mail..." />}>
      <VerificarEmail />
    </Suspense>
  );
}
