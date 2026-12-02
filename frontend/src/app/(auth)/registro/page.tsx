"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, listarDepartamentos, registrar } from "@/lib/api";
import { estilos } from "@/lib/estilos";
import type { Departamento, RolRegistro } from "@/lib/tipos";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import Boton from "@/components/Boton";
import Campo from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";

const OPCIONES_ROL: { valor: RolRegistro; titulo: string; detalle: string }[] = [
  { valor: "DUENO", titulo: "Dueño", detalle: "Busco quien pasee a mi mascota" },
  { valor: "PASEADOR", titulo: "Paseador", detalle: "Ofrezco paseos y traslados" },
];

export default function RegistroPage() {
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
  // Mensaje del backend después de registrarse ("Te enviamos un mail a ...").
  const [registrado, setRegistrado] = useState<string | null>(null);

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
      setRegistrado(respuesta.mensaje);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo completar el registro.");
    } finally {
      setEnviando(false);
    }
  }

  if (errorCarga) {
    return <EstadoError mensaje={errorCarga} />;
  }

  if (registrado) {
    return (
      <Tarjeta className="space-y-4 p-6 text-center sm:p-8">
        <h2 className="text-lg font-semibold text-zinc-900">Revisá tu mail</h2>
        <p role="status" className="text-sm text-zinc-600">
          {registrado} Hacé clic en el link del mail para activar tu cuenta y después iniciá sesión.
        </p>
        <Link href="/login" className={estilos.enlace}>
          Ir a iniciar sesión
        </Link>
      </Tarjeta>
    );
  }

  if (!departamentos) {
    return <EstadoCarga mensaje="Cargando formulario..." />;
  }

  return (
    <Tarjeta className="space-y-6 p-6 sm:p-8">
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
                className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-marca-600/30 ${
                  rol === opcion.valor
                    ? "border-marca-600 bg-marca-50 text-marca-900"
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
          <Campo id="nombre" etiqueta="Nombre">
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
          </Campo>
          <Campo id="apellido" etiqueta="Apellido">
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
          </Campo>
        </div>

        <Campo id="email" etiqueta="Email">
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
        </Campo>

        <Campo id="password" etiqueta="Contraseña" ayuda="Entre 8 y 72 caracteres.">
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
        </Campo>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo id="telefono" etiqueta="Teléfono" opcional>
            <input
              id="telefono"
              type="tel"
              autoComplete="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="+54 261 555-1234"
              className={estilos.campo}
            />
          </Campo>
          <Campo id="departamento" etiqueta="Departamento donde vivís">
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
          </Campo>
        </div>

        {rol === "PASEADOR" && (
          <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-sm font-semibold text-zinc-900">Datos de paseador</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo id="departamentoOperativo" etiqueta="Zona de trabajo">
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
              </Campo>

              <Campo id="experiencia" etiqueta="Años de experiencia">
                <input
                  id="experiencia"
                  type="number"
                  min={0}
                  value={experienciaAnios}
                  onChange={(e) => setExperienciaAnios(e.target.value)}
                  placeholder="0"
                  className={estilos.campo}
                />
              </Campo>
            </div>

            <Campo id="descripcion" etiqueta="Descripción" opcional>
              <textarea
                id="descripcion"
                maxLength={500}
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Contá qué mascotas paseás y en qué horarios."
                className={estilos.campo}
              />
            </Campo>
          </div>
        )}

        <Boton type="submit" disabled={enviando} className="w-full">
          {enviando ? "Creando cuenta..." : "Crear cuenta"}
        </Boton>
      </form>

      <p className="border-t border-zinc-100 pt-5 text-center text-sm text-zinc-500">
        ¿Ya tenés cuenta?{" "}
        <Link href="/login" className={estilos.enlace}>
          Iniciá sesión
        </Link>
      </p>
    </Tarjeta>
  );
};