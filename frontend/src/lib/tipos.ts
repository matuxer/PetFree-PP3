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
  createdAt: string;
}

export interface CrearSolicitudRequest {
  paseadorId: number;
  mascotaId: number;
  tipoServicioId: number;
  duracionHoras?: number;
  direccion?: string;
}
