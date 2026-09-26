/** 0.5 → "30 min", 1 → "1 h", 1.5 → "1 h 30 min". */
export function formatearDuracion(horas: number): string {
  const horasEnteras = Math.floor(horas);
  const minutos = Math.round((horas - horasEnteras) * 60);

  if (horasEnteras === 0) return `${minutos} min`;
  if (minutos === 0) return `${horasEnteras} h`;
  return `${horasEnteras} h ${minutos} min`;
}

export function formatearFecha(fechaIso: string): string {
  return new Date(fechaIso).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hourCycle: "h23" });
}
