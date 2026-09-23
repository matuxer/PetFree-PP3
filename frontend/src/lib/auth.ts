import type { Usuario } from "./tipos";

const CLAVE_TOKEN = "petfree_token";
const CLAVE_USUARIO = "petfree_usuario";

export function guardarSesion(token: string, usuario: Usuario): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CLAVE_TOKEN, token);
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

export function obtenerToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CLAVE_TOKEN);
}

export function obtenerUsuarioGuardado(): Usuario | null {
  if (typeof window === "undefined") return null;
  const datos = localStorage.getItem(CLAVE_USUARIO);
  if (!datos) return null;
  try {
    return JSON.parse(datos) as Usuario;
  } catch {
    return null;
  }
}

export function cerrarSesion(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_USUARIO);
}

export function haySesion(): boolean {
  return obtenerToken() !== null;
}
