export type Rol = "DUENO" | "PASEADOR" | "ADMIN";

export type RolRegistro = Extract<Rol, "DUENO" | "PASEADOR">;

export type Especie = "PERRO" | "GATO" | "OTRO";

export interface Departamento {
  id: number;
  nombre: string;
}

export interface TipoServicio {
  id: number;
  codigo: string;
  nombre: string;
  requiereDireccion: boolean;
  requiereDuracion: boolean;
}

export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  rol: Rol;
  departamentoId: number;
  departamentoNombre: string;
  activo: boolean;
  emailVerificado: boolean;
  createdAt: string;
}

export interface Paseador {
  id: number;
  usuarioId: number;
  nombre: string;
  apellido: string;
  telefono: string | null;
  departamentoOperativoId: number;
  departamentoOperativoNombre: string;
  experienciaAnios: number;
  descripcion: string | null;
  disponible: boolean;
  /** Promedio de 1 a 5 (0 si todavía no tiene reseñas). */
  promedioCalificaciones: number;
  cantidadCalificaciones: number;
}

export interface Mascota {
  id: number;
  nombre: string;
  especie: Especie;
  raza: string | null;
  edadAnios: number | null;
  observaciones: string | null;
  createdAt: string;
}

export interface ErrorResponse {
  codigo: string;
  mensaje: string;
  timestamp: string;
}

/** Respuesta con un único mensaje para mostrar (registro, verificación de mail). */
export interface MensajeResponse {
  mensaje: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface PerfilPaseadorRequest {
  departamentoOperativoId: number;
  experienciaAnios?: number;
  descripcion?: string;
}

export interface RegistroRequest {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  telefono?: string;
  rol: RolRegistro;
  departamentoId: number;
  perfilPaseador?: PerfilPaseadorRequest;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CrearMascotaRequest {
  nombre: string;
  especie: Especie;
  raza?: string;
  edadAnios?: number;
  observaciones?: string;
}

export type EstadoSolicitud =
  | "PENDIENTE_PASEADOR"
  | "ACEPTADO_PASEADOR"
  | "CONFIRMADO_DUENO"
  | "EN_CURSO"
  | "FINALIZADO"
  | "CANCELADO";

export interface Solicitud {
  id: number;
  duenoId: number;
  duenoNombre: string;
  paseadorId: number | null;
  paseadorNombre: string | null;
  mascotaId: number;
  mascotaNombre: string;
  tipoServicioId: number;
  tipoServicioCodigo: string;
  tipoServicioNombre: string;
  estado: EstadoSolicitud;
  duracionHoras: number | null;
  direccion: string | null;
  /** Hora local sin zona ("2026-12-03T10:00:00"). Es null en las solicitudes anteriores al calendario. */
  fechaHoraInicio: string | null;
  /** Momento real en que el paseador inició y finalizó el paseo (hora local sin zona). */
  iniciadoEn: string | null;
  finalizadoEn: string | null;
  createdAt: string;
  /** true si el dueño ya calificó este servicio. */
  calificada: boolean;
}

export type TipoBloqueo = "DOMINGO" | "FERIADO" | "OCUPADO";

/** Día en el que no se puede pedir turno, con el motivo. */
export interface DiaBloqueado {
  fecha: string;
  tipo: TipoBloqueo;
  motivo: string;
}

/** Un mes del calendario del dueño. */
export interface DiasDisponibles {
  /** Primer día en que se puede reservar (hoy), "AAAA-MM-DD". */
  reservaDesde: string;
  /** Último día en que se puede reservar (hoy + 60 días). */
  reservaHasta: string;
  /** Días del mes con al menos un horario libre. */
  disponibles: string[];
  /** Domingos, feriados y días en que el paseador ya tiene una solicitud (solo dentro de la ventana de reserva). */
  bloqueados: DiaBloqueado[];
}

/** Franja semanal que se repite: "lunes de 09:00 a 13:00". diaSemana: 1 = lunes ... 7 = domingo. */
export interface FranjaHoraria {
  id: number;
  diaSemana: number;
  horaDesde: string;
  horaHasta: string;
}

export interface FranjaRequest {
  diaSemana: number;
  horaDesde: string;
  horaHasta: string;
}

export interface CrearSolicitudRequest {
  paseadorId: number;
  mascotaId: number;
  tipoServicioId: number;
  duracionHoras?: number;
  direccion?: string;
  /** Hora local de Mendoza, SIN zona y sin "Z": "2026-12-03T10:00". */
  fechaHoraInicio: string;
}

// ---------- Calificaciones ----------

export interface Calificacion {
  id: number;
  solicitudId: number;
  duenoId: number;
  duenoNombre: string;
  paseadorId: number;
  paseadorNombre: string;
  puntaje: number;
  comentario: string | null;
  createdAt: string;
}

/** Reseñas de un paseador con su promedio. */
export interface CalificacionesPaseador {
  paseadorId: number;
  promedio: number;
  cantidad: number;
  calificaciones: Calificacion[];
}

export interface CrearCalificacionRequest {
  puntaje: number;
  comentario?: string;
}
