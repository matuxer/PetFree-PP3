// Clases de Tailwind que se repiten en varias pantallas. Tenerlas en un solo lugar
// mantiene botones, campos y tarjetas iguales en toda la aplicación.

const baseBoton =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const estilos = {
  tarjeta: "rounded-xl border border-zinc-200 bg-white shadow-sm",
  etiqueta: "block text-sm font-medium text-zinc-700",
  ayuda: "mt-1 text-xs text-zinc-500",
  campo:
    "mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm placeholder:text-zinc-400 focus:border-marca-600 focus:outline-none focus:ring-2 focus:ring-marca-600/20",
  botonPrimario: `${baseBoton} bg-marca-700 text-white shadow-sm hover:bg-marca-800`,
  botonSecundario: `${baseBoton} border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50`,
  botonPeligro: `${baseBoton} border border-zinc-300 bg-white text-red-700 hover:border-red-200 hover:bg-red-50`,
  enlace: "font-medium text-marca-700 hover:text-marca-800 hover:underline",
};
