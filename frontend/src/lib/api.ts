import { cerrarSesion, obtenerToken } from "./auth";
import type {
  AuthResponse,
  Calificacion,
  CalificacionesPaseador,
  CrearCalificacionRequest,
  CrearMascotaRequest,
  CrearSolicitudRequest,
  Departamento,
  DiasDisponibles,
  ErrorResponse,
  FranjaHoraria,
  FranjaRequest,
  LoginRequest,
  Mascota,
  MensajeResponse,
  Paseador,
  RegistroRequest,
  Solicitud,
  TipoServicio,
  Usuario,
} from "./tipos";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  readonly codigo: string;
  readonly status: number;

  constructor(status: number, error: ErrorResponse) {
    super(error.mensaje);
    this.name = "ApiError";
    this.codigo = error.codigo;
    this.status = status;
  }
}

const ERROR_GENERICO: ErrorResponse = {
  codigo: "ERROR_INTERNO",
  mensaje: "No se pudo conectar con el servidor. Probá de nuevo en unos segundos.",
  timestamp: new Date().toISOString(),
};

async function peticion<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const token = obtenerToken();
  const headers: HeadersInit = {
    ...(opciones.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opciones.headers,
  };

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api${ruta}`, { ...opciones, headers });
  } catch {
    throw new ApiError(0, ERROR_GENERICO);
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  const datos = await respuesta.json().catch(() => null);

  // Token vencido o inválido en medio de la sesión: se vuelve al login.
  // En el login, un 401 es "credenciales incorrectas" y se muestra en el formulario.
  if (respuesta.status === 401 && token && ruta !== "/auth/login") {
    cerrarSesion();
    window.location.replace("/login");
  }

  if (!respuesta.ok) {
    throw new ApiError(respuesta.status, (datos as ErrorResponse | null) ?? ERROR_GENERICO);
  }

  return datos as T;
}

const api = {
  get: <T>(ruta: string) => peticion<T>(ruta),
  post: <T>(ruta: string, body?: unknown) =>
    peticion<T>(ruta, { method: "POST", body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T>(ruta: string, body?: unknown) =>
    peticion<T>(ruta, { method: "PUT", body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(ruta: string) => peticion<T>(ruta, { method: "DELETE" }),
};

// ---------- Autenticación ----------

export function login(datos: LoginRequest): Promise<AuthResponse> {
  return api.post<AuthResponse>("/auth/login", datos);
}

/** Crea la cuenta y manda el mail de verificación. No inicia sesión: primero hay que verificar el mail. */
export function registrar(datos: RegistroRequest): Promise<MensajeResponse> {
  return api.post<MensajeResponse>("/auth/register", datos);
}

export function verificarEmail(token: string): Promise<MensajeResponse> {
  return api.post<MensajeResponse>("/auth/verificar", { token });
}

/** Pide un link de verificación nuevo. El backend responde siempre lo mismo, exista o no el mail. */
export function reenviarVerificacion(email: string): Promise<MensajeResponse> {
  return api.post<MensajeResponse>("/auth/reenviar-verificacion", { email });
}

export function obtenerUsuarioActual(): Promise<Usuario> {
  return api.get<Usuario>("/auth/me");
}

// ---------- Departamentos ----------

export function listarDepartamentos(): Promise<Departamento[]> {
  return api.get<Departamento[]>("/departamentos");
}

// ---------- Tipos de servicio ----------

export function listarTiposServicio(): Promise<TipoServicio[]> {
  return api.get<TipoServicio[]>("/tipos-servicio");
}

// ---------- Paseadores ----------

export function listarPaseadores(departamentoId: number | null): Promise<Paseador[]> {
  const filtro = departamentoId ? `?departamentoId=${departamentoId}` : "";
  return api.get<Paseador[]>(`/paseadores${filtro}`);
}

export function obtenerPaseador(id: number): Promise<Paseador> {
  return api.get<Paseador>(`/paseadores/${id}`);
}

// ---------- Mascotas ----------

export function listarMascotas(): Promise<Mascota[]> {
  return api.get<Mascota[]>("/mascotas");
}

export function crearMascota(datos: CrearMascotaRequest): Promise<Mascota> {
  return api.post<Mascota>("/mascotas", datos);
}

export function actualizarMascota(id: number, datos: CrearMascotaRequest): Promise<Mascota> {
  return api.put<Mascota>(`/mascotas/${id}`, datos);
}

export function eliminarMascota(id: number): Promise<void> {
  return api.delete<void>(`/mascotas/${id}`);
}

// ---------- Solicitudes ----------

export function crearSolicitud(datos: CrearSolicitudRequest): Promise<Solicitud> {
  return api.post<Solicitud>("/solicitudes", datos);
}

export function listarMisSolicitudes(): Promise<Solicitud[]> {
  return api.get<Solicitud[]>("/solicitudes/mias");
}

export function listarSolicitudesRecibidas(): Promise<Solicitud[]> {
  return api.get<Solicitud[]>("/solicitudes/recibidas");
}

export function aceptarSolicitud(id: number): Promise<Solicitud> {
  return api.post<Solicitud>(`/solicitudes/${id}/aceptar`);
}

export function rechazarSolicitud(id: number): Promise<Solicitud> {
  return api.post<Solicitud>(`/solicitudes/${id}/rechazar`);
}

export function confirmarSolicitud(id: number): Promise<Solicitud> {
  return api.post<Solicitud>(`/solicitudes/${id}/confirmar`);
}

export function cancelarSolicitud(id: number): Promise<Solicitud> {
  return api.post<Solicitud>(`/solicitudes/${id}/cancelar`);
}

export function iniciarSolicitud(id: number): Promise<Solicitud> {
  return api.post<Solicitud>(`/solicitudes/${id}/iniciar`);
}

export function finalizarSolicitud(id: number): Promise<Solicitud> {
  return api.post<Solicitud>(`/solicitudes/${id}/finalizar`);
}

// ---------- Disponibilidad (calendario) ----------
// Ojo: paseadorId es el id del USUARIO paseador (Paseador.usuarioId), no el del perfil.

/** Franjas semanales de un paseador, ordenadas por día y hora. */
export function obtenerDisponibilidad(paseadorId: number): Promise<FranjaHoraria[]> {
  return api.get<FranjaHoraria[]>(`/paseadores/${paseadorId}/disponibilidad`);
}

/** Reemplaza TODAS las franjas del paseador autenticado por la lista recibida. */
export function guardarMiDisponibilidad(franjas: FranjaRequest[]): Promise<FranjaHoraria[]> {
  return api.put<FranjaHoraria[]>("/paseadores/me/disponibilidad", { franjas });
}

/** Un mes del calendario: días con horarios libres, días bloqueados (con motivo) y hasta cuándo se puede reservar. */
export function listarDiasDisponibles(paseadorId: number, mes: string, duracionHoras: number): Promise<DiasDisponibles> {
  return api.get<DiasDisponibles>(`/paseadores/${paseadorId}/dias-disponibles?mes=${mes}&duracion=${duracionHoras}`);
}

/** Horas de inicio libres ("09:00", "09:30", ...) de un paseador en una fecha. */
export function listarHorariosLibres(paseadorId: number, fecha: string, duracionHoras: number): Promise<string[]> {
  return api.get<string[]>(`/paseadores/${paseadorId}/horarios-libres?fecha=${fecha}&duracion=${duracionHoras}`);
}

// ---------- Calificaciones ----------
// Ojo: paseadorUsuarioId es el id del USUARIO paseador (Paseador.usuarioId), no el del perfil.

/** El dueño califica (1 a 5) una solicitud finalizada. Solo una vez por solicitud. */
export function calificarSolicitud(solicitudId: number, datos: CrearCalificacionRequest): Promise<Calificacion> {
  return api.post<Calificacion>(`/calificaciones/solicitud/${solicitudId}`, datos);
}

/** Reseñas de un paseador, de la más nueva a la más vieja, con el promedio y la cantidad. */
export function listarCalificaciones(paseadorUsuarioId: number): Promise<CalificacionesPaseador> {
  return api.get<CalificacionesPaseador>(`/calificaciones/paseador/${paseadorUsuarioId}`);
}
