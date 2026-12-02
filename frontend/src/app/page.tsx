"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { haySesion } from "@/lib/auth";
import Logo from "@/components/Logo";
import { clasesBoton } from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (haySesion()) {
      router.replace("/paseadores");
    }
  }, [router]);

  return (
    <main className="flex flex-1 flex-col">
      {/* Presentación */}
      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
        <Logo tamanio="grande" />

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
          Todos los servicios que tu mascota necesita, en un solo lugar.
        </h1>

        <p className="max-w-2xl text-lg text-zinc-600">
          Encontrá servicios para el cuidado de tu mascota, conocé a sus prestadores
          y solicitá lo que necesitás de manera sencilla y segura.
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/registro" className={clasesBoton("primario")}>
            Crear cuenta
          </Link>

          <Link href="/login" className={clasesBoton("secundario")}>
            Ingresar
          </Link>
        </div>
      </section>

      {/* Qué es PetFree */}
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-2xl font-bold text-zinc-900">
            ¿Qué es PetFree?
          </h2>

          <p className="mt-4 text-zinc-600">
            PetFree es una plataforma que conecta a dueños de mascotas con personas
            que ofrecen distintos servicios, como paseos, peluquería y atención
            veterinaria. Nuestro objetivo es facilitar el acceso a estos servicios
            y hacer más sencillo el cuidado de tus compañeros.
          </p>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <h2 className="text-center text-2xl font-bold text-zinc-900">
          ¿Cómo funciona?
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <Tarjeta como="article" className="p-6">
            <span className="text-3xl font-bold text-marca-700">01</span>
            <h3 className="mt-4 font-semibold text-zinc-900">
              Elegís un paseador
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              Explorá los perfiles y encontrá el paseador que mejor se adapte
              a las necesidades de tu mascota.
            </p>
          </Tarjeta>
          <Tarjeta como="article" className="p-6">
            <span className="text-3xl font-bold text-marca-700">02</span>
            <h3 className="mt-4 font-semibold text-zinc-900">
              Pedís el servicio
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              Enviá una solicitud al paseador que elegiste con los detalles
              del servicio elegido.
            </p>
          </Tarjeta>
          <Tarjeta como="article" className="p-6">
            <span className="text-3xl font-bold text-marca-700">03</span>
            <h3 className="mt-4 font-semibold text-zinc-900">
              El paseador acepta y vos confirmás
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              Una vez aceptada la solicitud, confirmás el servicio y coordinás
              con el paseador.
            </p>
          </Tarjeta>
        </div>
      </section>
    </main>
  );
}
