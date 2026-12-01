
"use client";

import { 
  createContext, 
  useCallback, 
  useContext, 
  useEffect, 
  useMemo, 
  useRef, 
  useState } from "react";
import type { ReactNode } from "react";

interface Toast {
  id: number;
  mensaje: string;
}

interface ToastContextType {
  mostrarToast: (mensaje: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

interface Props {
  children: ReactNode;
}

export default function ToastProvider({ children }: Props) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const siguienteId = useRef(0);
  const temporizadores = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const mostrarToast = useCallback((mensaje: string) => {
    const id = ++siguienteId.current;

    setToasts((actuales) => [...actuales, { id, mensaje }]);

    const temporizador = setTimeout(() => {
      setToasts((actuales) => actuales.filter((toast) => toast.id !== id));
      temporizadores.current.delete(id);
    }, 3000);

    temporizadores.current.set(id, temporizador);
  }, []);

  useEffect(() => {
    const temporizadoresActuales = temporizadores.current;

  return () => {
    temporizadoresActuales.forEach((temporizador) => {
      clearTimeout(temporizador);
    });

    temporizadoresActuales.clear();
  };
}, []);

  const valor = useMemo(() => ({ mostrarToast }), [mostrarToast]);

  return (
    <ToastContext.Provider value={valor}>
      {children}

      <div
        className="fixed bottom-4 right-4 z-100 flex flex-col gap-2"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="rounded-lg bg-zinc-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
          >
            {toast.mensaje}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const contexto = useContext(ToastContext);

  if (!contexto) {
    throw new Error("useToast debe utilizarse dentro de ToastProvider.");
  }

  return contexto;
}
