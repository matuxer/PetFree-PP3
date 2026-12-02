"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useUsuarioActual } from "@/hooks/useUsuarioActual";
import {
  ApiError,
  crearSolicitud,
  listarDiasDisponibles,
  listarHorariosLibres,
  listarMascotas,
  listarTiposServicio,
} from "@/lib/api";
import { estilos } from "@/lib/estilos";
import { aMesIso, formatearDiaLargo, formatearDuracion } from "@/lib/formato";
import type { DiasDisponibles, Mascota, TipoServicio } from "@/lib/tipos";
import CalendarioTurnos from "@/components/CalendarioTurnos";
import EncabezadoPagina from "@/components/EncabezadoPagina";
import EstadoCarga from "@/components/EstadoCarga";
import EstadoError from "@/components/EstadoError";
import EstadoVacio from "@/components/EstadoVacio";
import Boton, { clasesBoton } from "@/components/Boton";
import Campo from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";
import { useToast } from "@/components/ToastProvider";

// RN1: un paseo no puede superar las 2 horas.
const OPCIONES_DURACION = [0.5, 1, 1.5, 2];

// Peluquería y veterinaria no piden duración, pero en la agenda del paseador ocupan 1 hora.
const DURACION_SIN_DURACION_HORAS = 1;

// Respuesta de una consulta al backend, junto con la "clave" (mes/fecha + duración) para la que se pidió.
// Si la clave no coincide con la actual, el dato es viejo y se considera "cargando".
interface ResultadoConsulta {
  clave: string;
  valores: string[];
}

// Datos de un mes del calendario, junto con la clave (mes + duración) para la que se pidieron.
interface ResultadoDias {
  clave: string;
  datos: DiasDisponibles;
}

function mesDeHoy(): { anio: number; mes: number } {
  const hoy = new Date();
  return { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 };
}

function claseOpcion(seleccionada: boolean): string {
  return `cursor-pointer rounded-lg border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-marca-600/30 ${
    seleccionada ? "border-marca-600 bg-marca-50 text-marca-900" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
  }`;
}

function FormularioNuevaSolicitud() {
  const router = useRouter();
  const usuario = useUsuarioActual();
  const searchParams = useSearchParams();

  const paseadorId = Number(searchParams.get("paseadorId"));
  const paseadorNombre = `${searchParams.get("nombre") ?? ""} ${searchParams.get("apellido") ?? ""}`.trim();

  const [mascotas, setMascotas] = useState<Mascota[] | null>(null);
  const [tiposServicio, setTiposServicio] = useState<TipoServicio[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [mascotaId, setMascotaId] = useState("");
  const [tipoServicioId, setTipoServicioId] = useState("");
  const [duracionHoras, setDuracionHoras] = useState(1);
  const [direccion, setDireccion] = useState("");

  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const { mostrarToast } = useToast();

  // Calendario: mes que se está viendo, y el día y la hora elegidos.
  const [mesInicial] = useState(mesDeHoy);
  const [vista, setVista] = useState(mesInicial);
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string | null>(null);
  const [horaSeleccionada, setHoraSeleccionada] = useState<string | null>(null);
  const [resultadoDias, setResultadoDias] = useState<ResultadoDias | null>(null);
  const [resultadoHoras, setResultadoHoras] = useState<ResultadoConsulta | null>(null);
  const [errorCalendario, setErrorCalendario] = useState<string | null>(null);

  useEffect(() => {
    if (usuario.rol !== "DUENO") return;
    let vigente = true;
    Promise.all([listarMascotas(), listarTiposServicio()])
      .then(([listaMascotas, listaTipos]) => {
        if (!vigente) return;
        setMascotas(listaMascotas);
        setTiposServicio(listaTipos);
        if (listaMascotas.length > 0) setMascotaId(String(listaMascotas[0].id));
        if (listaTipos.length > 0) setTipoServicioId(String(listaTipos[0].id));
      })
      .catch((e) => {
        if (vigente) setErrorCarga(e instanceof ApiError ? e.message : "No se pudo cargar el formulario.");
      });
    return () => {
      vigente = false;
    };
  }, [usuario.rol]);

  const tipoServicioSeleccionado = useMemo(
    () => tiposServicio?.find((t) => String(t.id) === tipoServicioId) ?? null,
    [tiposServicio, tipoServicioId],
  );
  const mascotaSeleccionada = useMemo(
    () => mascotas?.find((m) => String(m.id) === mascotaId) ?? null,
    [mascotas, mascotaId],
  );

  // La duración cambia qué horarios entran en cada franja, así que también cambia qué días tienen lugar.
  const duracionEfectiva = tipoServicioSeleccionado?.requiereDuracion ? duracionHoras : DURACION_SIN_DURACION_HORAS;
  const mesConsultado = aMesIso(vista.anio, vista.mes);
  const claveDias = `${mesConsultado}|${duracionEfectiva}`;
  const claveHoras = `${fechaSeleccionada ?? ""}|${duracionEfectiva}`;

  // Días del mes con horarios libres: se vuelve a pedir al cambiar de mes o de duración.
  useEffect(() => {
    if (usuario.rol !== "DUENO" || !paseadorId) return;
    let vigente = true;
    listarDiasDisponibles(paseadorId, mesConsultado, duracionEfectiva)
      .then((datos) => {
        if (!vigente) return;
        setResultadoDias({ clave: claveDias, datos });
        setErrorCalendario(null);
      })
      .catch((e) => {
        if (vigente) setErrorCalendario(e instanceof ApiError ? e.message : "No se pudieron cargar los días disponibles.");
      });
    return () => {
      vigente = false;
    };
  }, [usuario.rol, paseadorId, mesConsultado, duracionEfectiva, claveDias]);

  // Horarios libres del día elegido: se vuelve a pedir al cambiar de día o de duración.
  useEffect(() => {
    if (usuario.rol !== "DUENO" || !paseadorId || !fechaSeleccionada) return;
    let vigente = true;
    listarHorariosLibres(paseadorId, fechaSeleccionada, duracionEfectiva)
      .then((horas) => {
        if (!vigente) return;
        setResultadoHoras({ clave: claveHoras, valores: horas });
        setErrorCalendario(null);
      })
      .catch((e) => {
        if (vigente) setErrorCalendario(e instanceof ApiError ? e.message : "No se pudieron cargar los horarios.");
      });
    return () => {
      vigente = false;
    };
  }, [usuario.rol, paseadorId, fechaSeleccionada, duracionEfectiva, claveHoras]);

  const datosDias = resultadoDias?.clave === claveDias ? resultadoDias.datos : null;
  const diasDisponibles = datosDias?.disponibles ?? [];
  const bloqueados = datosDias?.bloqueados ?? [];
  // El último día reservable no cambia entre meses: se usa el de la última respuesta recibida.
  const reservaHasta = resultadoDias?.datos.reservaHasta ?? null;
  const puedeIrAdelante = reservaHasta !== null && mesConsultado < reservaHasta.slice(0, 7);
  const cargandoDias = !errorCalendario && resultadoDias?.clave !== claveDias;
  const horariosLibres = resultadoHoras?.clave === claveHoras ? resultadoHoras.valores : [];
  const cargandoHorarios = fechaSeleccionada !== null && !errorCalendario && resultadoHoras?.clave !== claveHoras;

  // Si al cambiar la duración la hora elegida ya no está libre, deja de valer (sin tocar el estado).
  const horaElegida = horaSeleccionada !== null && horariosLibres.includes(horaSeleccionada) ? horaSeleccionada : null;

  if (usuario.rol !== "DUENO") {
    return <EstadoError mensaje="Solo los dueños de mascotas pueden solicitar un servicio." />;
  }

  if (!paseadorId || Number.isNaN(paseadorId)) {
    return (
      <EstadoError mensaje="Falta elegir un paseador. Volvé a la búsqueda y elegí uno desde su ficha." />
    );
  }

  const puedeIrAtras = vista.anio > mesInicial.anio || (vista.anio === mesInicial.anio && vista.mes > mesInicial.mes);

  function cambiarMes(delta: -1 | 1) {
    // Al cambiar de mes se borra el día elegido: así el panel de horarios no queda mostrando un día de otro mes.
    setFechaSeleccionada(null);
    setHoraSeleccionada(null);
    setVista((actual) => {
      const mes = actual.mes + delta;
      if (mes < 1) return { anio: actual.anio - 1, mes: 12 };
      if (mes > 12) return { anio: actual.anio + 1, mes: 1 };
      return { anio: actual.anio, mes };
    });
  }

  function elegirFecha(fecha: string) {
    setFechaSeleccionada(fecha);
    setHoraSeleccionada(null);
  }

  async function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    if (!tipoServicioSeleccionado || !mascotaSeleccionada || !fechaSeleccionada || !horaElegida) return;

    setErrorEnvio(null);
    setEnviando(true);
    try {
      await crearSolicitud({
        paseadorId,
        mascotaId: Number(mascotaId),
        tipoServicioId: Number(tipoServicioId),
        duracionHoras: tipoServicioSeleccionado.requiereDuracion ? duracionHoras : undefined,
        direccion: tipoServicioSeleccionado.requiereDireccion ? direccion.trim() : undefined,
        // "2026-12-03T10:00", sin "Z". Con toISOString() el turno se correría 3 horas (UTC).
        fechaHoraInicio: `${fechaSeleccionada}T${horaElegida}`,
      });
      mostrarToast("Solicitud enviada");
      router.push("/solicitudes");
    } catch (e) {
      setErrorEnvio(e instanceof ApiError ? e.message : "No se pudo crear la solicitud.");
    } finally {
      setEnviando(false);
    }
  }

  if (errorCarga) {
    return <EstadoError mensaje={errorCarga} />;
  }

  if (!mascotas || !tiposServicio) {
    return <EstadoCarga mensaje="Cargando formulario..." />;
  }

  if (mascotas.length === 0) {
    return (
      <EstadoVacio mensaje="Necesitás cargar al menos una mascota antes de pedir un servicio.">
        <Link href="/mascotas" className={clasesBoton("secundario")}>
          Ir a Mis mascotas
        </Link>
      </EstadoVacio>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link href="/paseadores" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← Volver a paseadores
        </Link>
        <EncabezadoPagina titulo="Nueva solicitud" descripcion={`Pedido para ${paseadorNombre}`} />
      </div>

      {errorEnvio && <EstadoError mensaje={errorEnvio} />}

      <form onSubmit={manejarEnvio} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Tarjeta className="space-y-6 p-5 sm:p-6 lg:col-span-2">
          <Campo id="mascota" etiqueta="Mascota">
            <select
              id="mascota"
              required
              value={mascotaId}
              onChange={(e) => setMascotaId(e.target.value)}
              className={estilos.campo}
            >
              {mascotas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </Campo>

          <fieldset>
            <legend className={estilos.etiqueta}>Tipo de servicio</legend>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {tiposServicio.map((t) => (
                <label key={t.id} className={claseOpcion(String(t.id) === tipoServicioId)}>
                  <input
                    type="radio"
                    name="tipoServicio"
                    className="sr-only"
                    checked={String(t.id) === tipoServicioId}
                    onChange={() => setTipoServicioId(String(t.id))}
                  />
                  <span className="block font-medium">{t.nombre}</span>
                  <span className="block text-xs text-zinc-500">
                    {t.requiereDuracion ? "Hasta 2 horas" : t.requiereDireccion ? "Traslado a una dirección" : ""}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {tipoServicioSeleccionado?.requiereDuracion && (
            <fieldset>
              <legend className={estilos.etiqueta}>Duración</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {OPCIONES_DURACION.map((opcion) => (
                  <label
                    key={opcion}
                    className={`${claseOpcion(opcion === duracionHoras)} whitespace-nowrap text-center font-medium`}
                  >
                    <input
                      type="radio"
                      name="duracion"
                      className="sr-only"
                      checked={opcion === duracionHoras}
                      onChange={() => setDuracionHoras(opcion)}
                    />
                    {formatearDuracion(opcion)}
                  </label>
                ))}
              </div>
              <p className={estilos.ayuda}>Un paseo puede durar como máximo 2 horas.</p>
            </fieldset>
          )}

          {tipoServicioSeleccionado?.requiereDireccion && (
            <Campo id="direccion" etiqueta="Dirección del establecimiento">
              <input
                id="direccion"
                type="text"
                required
                maxLength={200}
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Calle, número y localidad"
                className={estilos.campo}
              />
            </Campo>
          )}

          <fieldset>
            <legend className={estilos.etiqueta}>Fecha y horario</legend>
            <p className={estilos.ayuda}>
              Elegí un día resaltado y después uno de los horarios libres de {paseadorNombre}.
              {!tipoServicioSeleccionado?.requiereDuracion && " Este servicio reserva 1 hora en su agenda."}
            </p>

            {errorCalendario && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {errorCalendario}
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <CalendarioTurnos
                anio={vista.anio}
                mes={vista.mes}
                diasDisponibles={diasDisponibles}
                bloqueados={bloqueados}
                reservaHasta={reservaHasta}
                fechaSeleccionada={fechaSeleccionada}
                cargando={cargandoDias}
                puedeIrAtras={puedeIrAtras}
                puedeIrAdelante={puedeIrAdelante}
                onSeleccionar={elegirFecha}
                onCambiarMes={cambiarMes}
              />

              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  {fechaSeleccionada ? `Horarios del ${formatearDiaLargo(fechaSeleccionada)}` : "Horarios libres"}
                </h3>
                <div className="mt-2" aria-live="polite">
                  {!fechaSeleccionada ? (
                    <p className={estilos.ayuda}>Elegí un día del calendario para ver los horarios.</p>
                  ) : cargandoHorarios ? (
                    <p className={estilos.ayuda}>Buscando horarios...</p>
                  ) : horariosLibres.length === 0 ? (
                    <p className={estilos.ayuda}>
                      No quedan horarios libres ese día para un turno de {formatearDuracion(duracionEfectiva)}. Probá con
                      otro día.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {horariosLibres.map((hora) => (
                        <button
                          key={hora}
                          type="button"
                          aria-pressed={hora === horaElegida}
                          onClick={() => setHoraSeleccionada(hora)}
                          className={`${claseOpcion(hora === horaElegida)} text-center font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600/40`}
                        >
                          {hora}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </fieldset>
        </Tarjeta>

        <Tarjeta como="aside" className="space-y-4 p-5 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold text-zinc-900">Resumen</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Paseador</dt>
              <dd className="text-right font-medium text-zinc-900">{paseadorNombre}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Mascota</dt>
              <dd className="text-right font-medium text-zinc-900">{mascotaSeleccionada?.nombre ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Servicio</dt>
              <dd className="text-right font-medium text-zinc-900">{tipoServicioSeleccionado?.nombre ?? "—"}</dd>
            </div>
            {tipoServicioSeleccionado?.requiereDuracion && (
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-500">Duración</dt>
                <dd className="text-right font-medium text-zinc-900">{formatearDuracion(duracionHoras)}</dd>
              </div>
            )}
            {tipoServicioSeleccionado?.requiereDireccion && (
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-zinc-500">Dirección</dt>
                <dd className="break-words text-right font-medium text-zinc-900">{direccion.trim() || "—"}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-zinc-500">Turno</dt>
              <dd className="text-right font-medium text-zinc-900">
                {fechaSeleccionada && horaElegida ? `${formatearDiaLargo(fechaSeleccionada)}, ${horaElegida} h` : "—"}
              </dd>
            </div>
          </dl>
          <p className="border-t border-zinc-100 pt-4 text-xs text-zinc-500">
            El paseador tiene que aceptar y después vos confirmás. Recién ahí el servicio queda cerrado.
          </p>
          <div className="flex flex-col gap-2">
            {!horaElegida && <p className="text-xs text-zinc-500">Elegí un día y un horario para poder enviar la solicitud.</p>}
            <Boton type="submit" disabled={enviando || !horaElegida} className="w-full">
              {enviando ? "Enviando..." : "Enviar solicitud"}
            </Boton>
            <Link href="/paseadores" className={clasesBoton("secundario", "w-full")}>
              Cancelar
            </Link>
          </div>
        </Tarjeta>
      </form>
    </div>
  );
}

export default function NuevaSolicitudPage() {
  return (
    <Suspense fallback={<EstadoCarga mensaje="Cargando..." />}>
      <FormularioNuevaSolicitud />
    </Suspense>
  );
}
