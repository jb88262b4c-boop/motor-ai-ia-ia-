"use client";

import { useFormState, useFormStatus } from "react-dom";
import { login, signup } from "./actions";

import type { AuthState } from "./actions";
type State = AuthState;
const initialState: State = {};

function SubmitButton({
  action,
  variant,
  children,
}: {
  action: (payload: FormData) => void;
  variant: "primary" | "ghost";
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  const cls =
    variant === "primary"
      ? "bg-ink text-white"
      : "border-[1.5px] border-line text-ink";
  return (
    <button
      type="submit"
      formAction={action}
      disabled={pending}
      className={`${cls} font-semibold text-sm px-5 py-2.5 rounded disabled:opacity-60`}
    >
      {children}
    </button>
  );
}

export default function LoginPage() {
  const [loginState, loginAction] = useFormState(login, initialState);
  const [signupState, signupAction] = useFormState(signup, initialState);

  return (
    <div className="min-h-screen flex">
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="font-mono text-xs tracking-[0.14em] text-accent uppercase">
            Cumplimiento normativo · PBCyFT
          </div>
          <h1 className="font-serif text-4xl font-semibold text-ink mt-3 mb-2">
            Motor de Auditoría
          </h1>
          <p className="text-[15px] text-[#5B6470] leading-relaxed mb-7">
            Verificación documental contra bibliotecas de normativa, con
            veredictos citados sobre la evidencia aportada.
          </p>

          <form action={loginAction} className="space-y-4">
            <div>
              <label className="block text-[13px] font-semibold mb-1.5">
                Correo
              </label>
              <input
                name="email"
                type="email"
                required
                className="w-full px-3.5 py-2.5 border-[1.5px] border-line rounded bg-white text-sm"
                placeholder="tucorreo@empresa.com"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold mb-1.5">
                Contraseña
              </label>
              <input
                name="password"
                type="password"
                required
                className="w-full px-3.5 py-2.5 border-[1.5px] border-line rounded bg-white text-sm"
                placeholder="••••••••"
              />
            </div>

            {loginState?.error && (
              <div className="text-nocumple text-[13px]">
                {loginState.error}
              </div>
            )}
            {signupState?.error && (
              <div className="text-nocumple text-[13px]">
                {signupState.error}
              </div>
            )}
            {signupState?.ok && (
              <div className="text-cumple text-[13px]">{signupState.ok}</div>
            )}

            <div className="flex gap-2.5 pt-1">
              <SubmitButton action={loginAction} variant="primary">
                Entrar
              </SubmitButton>
              <SubmitButton action={signupAction} variant="ghost">
                Crear cuenta
              </SubmitButton>
            </div>
          </form>
        </div>
      </div>

      <div className="hidden md:flex flex-1 bg-ink items-center justify-center p-10">
        <div className="max-w-md">
          <p className="font-serif text-2xl leading-relaxed text-white font-medium">
            “El acta hace referencia a la aprobación de la formación, pero el
            documento no está firmado, por lo que no se considera evidencia
            válida.”
          </p>
          <p className="font-mono text-[12.5px] text-[#8FA3C4] mt-5 tracking-wide">
            HALLAZGO · Formación anual en PBCyFT · Art. 29 Ley 10/2010
          </p>
        </div>
      </div>
    </div>
  );
}
