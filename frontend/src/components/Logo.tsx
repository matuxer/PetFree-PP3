interface Props {
  tamanio?: "chico" | "grande";
}

export default function Logo({ tamanio = "chico" }: Props) {
  const grande = tamanio === "grande";

  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`flex items-center justify-center rounded-lg bg-marca-700 text-white ${
          grande ? "h-10 w-10" : "h-8 w-8"
        }`}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={grande ? "h-6 w-6" : "h-5 w-5"}>
          <circle cx="6.5" cy="9" r="2" />
          <circle cx="10" cy="5.5" r="2" />
          <circle cx="14" cy="5.5" r="2" />
          <circle cx="17.5" cy="9" r="2" />
          <path d="M12 11c-2.8 0-5.5 3.2-5.5 5.6 0 1.6 1.2 2.4 2.6 2.4 1.1 0 1.9-.5 2.9-.5s1.8.5 2.9.5c1.4 0 2.6-.8 2.6-2.4C17.5 14.2 14.8 11 12 11z" />
        </svg>
      </span>
      <span className={`font-semibold tracking-tight text-zinc-900 ${grande ? "text-xl" : "text-base"}`}>
        I Want Your Pet Free
      </span>
    </span>
  );
}
