"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, listarDepartamentos, registrar } from "@/lib/api";
import { guardarSesion } from "@/lib/auth";
import { estilos } from "@/lib/estilos";
import type { Departamento, RolRegistro } from "@/lib/tipos";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";

const OPCIONES_ROL: { valor: RolRegistro; titulo: string; detalle: string }[] = [
  { valor: "DUENO", titulo: "Dueño", detalle: "Busco quien pasee a mi mascota" },
  { valor: "PASEADOR", titulo: "Paseador", detalle: "Ofrezco paseos y traslados" },
];

export default function RegistroPage() {
  const router = useRouter();

  const [departamentos, setDepartamentos] = useState<Departamento[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [telefono, setTelefono] = useState("");
  const [rol, setRol] = useState<RolRegistro>("DUENO");
  const [departamentoId, setDepartamentoId] = useState("");
  const [departamentoOperativoId, setDepartamentoOperativoId] = useState("");
  const [experienciaAnios, setExperienciaAnios] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vigente = true;
    listarDepartamentos()
      .then((lista) => {
        if (!vigente) return;
        setDepartamentos(lista);
        if (lista.length > 0) {
          setDepartamentoId(String(lista[0].id));
          setDepartamentoOperativoId(String(lista[0].id));
        }
      })
      .catch((e) => {
        if (vigente) {
          setErrorCarga(e instanceof ApiError ? e.message : "No se pudieron cargar los departamentos.");
        }
      });
    return () => {
      vigente = false;
    };
  }, []);

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const respuesta = await registrar({
        nombre,
        apellido,
        email,
        password,
        telefono: telefono.trim() || undefined,
        rol,
        departamentoId: Number(departamentoId),
        perfilPaseador:
          rol === "PASEADOR"
            ? {
                departamentoOperativoId: Number(departamentoOperativoId),
                experienciaAnios: experienciaAnios.trim() ? Number(experienciaAnios) : undefined,
                descripcion: descripcion.trim() || undefined,
              }
            : undefined,
      });
      guardarSesion(respuesta.token, respuesta.usuario);
      router.push("/paseadores");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo completar el registro.");
    } finally {
      setEnviando(false);
    }
  }

  if (errorCarga) {
    return <EstadoError mensaje={errorCarga} />;
  }

  if (!departamentos) {
    return <EstadoCarga mensaje="Cargando formulario..." />;
  }

  return (
    <div className={`${estilos.tarjeta} space-y-6 p-6 sm:p-8`}>
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Crear cuenta</h2>
        <p className="mt-1 text-sm text-zinc-500">Completá tus datos para empezar.</p>
      </div>

      {error && <EstadoError mensaje={error} />}

      <form onSubmit={manejarEnvio} className="space-y-5">
        <fieldset>
          <legend className={estilos.etiqueta}>Quiero registrarme como</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {OPCIONES_ROL.map((opcion) => (
              <label
                key={opcion.valor}
                className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-600/30 ${
                  rol === opcion.valor
                    ? "border-teal-600 bg-teal-50 text-teal-900"
                    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <input
                  type="radio"
                  name="rol"
                  className="sr-only"
                  checked={rol === opcion.valor}
                  onChange={() => setRol(opcion.valor)}
                />
                <span className="block font-medium">{opcion.titulo}</span>
                <span className="block text-xs text-zinc-500">{opcion.detalle}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="nombre" className={estilos.etiqueta}>
              Nombre
            </label>
            <input
              id="nombre"
              type="text"
              required
              maxLength={80}
              autoComplete="given-name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className={estilos.campo}
            />
          </div>
          <div>
            <label htmlFor="apellido" className={estilos.etiqueta}>
              Apellido
            </label>
            <input
              id="apellido"
              type="text"
              required
              maxLength={80}
              autoComplete="family-name"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              className={estilos.campo}
            />
          </div>
        </div>

        <div>
          <label htmlFor="email" className={estilos.etiqueta}>
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            maxLength={160}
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
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={estilos.campo}
          />
          <p className={estilos.ayuda}>Entre 8 y 72 caracteres.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="telefono" className={estilos.etiqueta}>
              Teléfono <span className="font-normal text-zinc-400">(opcional)</span>
            </label>
            <input
              id="telefono"
              type="tel"
              autoComplete="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="+54 261 555-1234"
              className={estilos.campo}
            />
          </div>
          <div>
            <label htmlFor="departamento" className={estilos.etiqueta}>
              Departamento donde vivís
            </label>
            <select
              id="departamento"
              required
              value={departamentoId}
              onChange={(e) => setDepartamentoId(e.target.value)}
              className={estilos.campo}
            >
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {rol === "PASEADOR" && (
          <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-sm font-semibold text-zinc-900">Datos de paseador</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="departamentoOperativo" className={estilos.etiqueta}>
                  Zona de trabajo
                </label>
                <select
                  id="departamentoOperativo"
                  required
                  value={departamentoOperativoId}
                  onChange={(e) => setDepartamentoOperativoId(e.target.value)}
                  className={estilos.campo}
                >
                  {departamentos.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="experiencia" className={estilos.etiqueta}>
                  Años de experiencia
                </label>
                <input
                  id="experiencia"
                  type="number"
                  min={0}
                  value={experienciaAnios}
                  onChange={(e) => setExperienciaAnios(e.target.value)}
                  placeholder="0"
                  className={estilos.campo}
                />
              </div>
            </div>

            <div>
              <label htmlFor="descripcion" className={estilos.etiqueta}>
                Descripción <span className="font-normal text-zinc-400">(opcional)</span>
              </label>
              <textarea
                id="descripcion"
                maxLength={500}
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Contá qué mascotas paseás y en qué horarios."
                className={estilos.campo}
              />
            </div>
          </div>
        )}

        <button type="submit" disabled={enviando} className={`${estilos.botonPrimario} w-full`}>
          {enviando ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </form>

      <p className="border-t border-zinc-100 pt-5 text-center text-sm text-zinc-500">
        ¿Ya tenés cuenta?{" "}
        <Link href="/login" className={estilos.enlace}>
          Iniciá sesión
        </Link>
      </p>
    </div>
  );
}
