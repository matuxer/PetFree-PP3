"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { haySesion } from "@/lib/auth";
import EstadoCarga from "@/components/EstadoCarga";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace(haySesion() ? "/paseadores" : "/login");
  }, [router]);

  return (
    <div className="flex flex-1 items-center justify-center">
      <EstadoCarga mensaje="Cargando..." />
    </div>
  );
}
