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

// ---------- Calendario ----------
// Las fechas del calendario viajan como texto "AAAA-MM-DD". Se arman a partir de sus partes y NUNCA
// con toISOString() ni con new Date("2026-12-03"): esas formas pasan por UTC y, en Argentina
// (UTC-3), el día o la hora se corren 3 horas.

/** (2026, 12, 3) → "2026-12-03". El mes va de 1 a 12. */
export function aFechaIso(anio: number, mes: number, dia: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** (2026, 12) → "2026-12". */
export function aMesIso(anio: number, mes: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}`;
}

/** "2026-12-03" → Date a medianoche en hora local. */
function parsearFechaIso(fecha: string): Date {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

/** (2026, 12) → "Diciembre de 2026". */
export function formatearMes(anio: number, mes: number): string {
  const texto = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(new Date(anio, mes - 1, 1));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "2026-12-08" → "8 dic". */
export function formatearDiaCorto(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" })
    .format(parsearFechaIso(fecha))
    .replace(".", "");
}

/** "2026-12-03" → "jueves 3 de diciembre". */
export function formatearDiaLargo(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long" })
    .format(parsearFechaIso(fecha))
    .replace(",", "");
}

/** "2026-12-03T10:00:00" → "jue 3 dic, 10:00". La cadena no tiene zona: se interpreta como hora local. */
export function formatearTurno(fechaHoraIso: string | Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(fechaHoraIso))
    .replace(/,/g, "")
    .replace(/\./g, "");
}

// ---------- Calificaciones ----------

/** 4.6 → "4,6"; 5 → "5". */
export function formatearPromedio(promedio: number): string {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(promedio);
}
