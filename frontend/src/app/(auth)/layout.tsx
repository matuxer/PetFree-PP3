import Logo from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <Logo tamanio="grande" />
          <p className="text-sm text-zinc-500">Paseos y traslados para tu mascota en Mendoza</p>
        </div>
        {children}
      </div>
    </div>
  );
}
