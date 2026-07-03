import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { NavLink } from "./nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-ink flex flex-col shrink-0">
        <div className="px-5 pt-6 pb-4">
          <div className="font-serif text-lg font-semibold text-white">
            Motor de Auditoría
          </div>
          <div className="font-mono text-[10.5px] tracking-[0.12em] text-[#8FA3C4] uppercase mt-1">
            PBCyFT · v0.1
          </div>
        </div>
        <nav className="mt-2">
          <NavLink href="/clientes">Clientes</NavLink>
          <NavLink href="/biblioteca">Bibliotecas</NavLink>
          <NavLink href="/plan-auditoria">Plan de auditoría</NavLink>
        </nav>
        <div className="mt-auto p-4 border-t border-[#2A3A57]">
          <div className="text-[13px] text-white font-semibold truncate">
            {user.email}
          </div>
          <form action={signOut}>
            <button className="mt-2.5 border border-[#3A4C6E] bg-transparent text-[#C7D2E4] rounded px-3 py-1.5 text-[12.5px] font-semibold">
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 px-9 py-8 max-w-5xl min-w-0">{children}</main>
    </div>
  );
}
