"use client";

const PUNTAJES = [1, 2, 3, 4, 5];

interface Props {
  /** Puntaje de 0 a 5 (puede tener decimales cuando es un promedio). */
  valor: number;
  /** Si se pasa, las estrellas se pueden elegir; si no, solo muestran el puntaje. */
  onCambiar?: (valor: number) => void;
}

/** Estrellas de 1 a 5: para mostrar un puntaje o para elegirlo en un formulario. */
export default function Estrellas({ valor, onCambiar }: Props) {
  const redondeado = Math.round(valor);

  if (!onCambiar) {
    return (
      <span className="inline-flex text-amber-500" role="img" aria-label={`${redondeado} de 5 estrellas`}>
        {PUNTAJES.map((n) => (
          <span key={n} aria-hidden="true" className={n <= redondeado ? "" : "text-zinc-300"}>
            ★
          </span>
        ))}
      </span>
    );
  }

  return (
    <div className="flex gap-1" role="group" aria-label="Puntaje">
      {PUNTAJES.map((n) => (
        <button
          key={n}
          type="button"
          aria-label={n === 1 ? "1 estrella" : `${n} estrellas`}
          aria-pressed={n === valor}
          onClick={() => onCambiar(n)}
          className={`rounded text-3xl leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 ${
            n <= valor ? "text-amber-500" : "text-zinc-300 hover:text-amber-300"
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
