import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { crearCliente } from "./actions";

export default async function ClientesPage() {
  const supabase = createClient();
  const { data: clientes } = await supabase
    .from("clientes")
    .select("id, nombre, sector")
    .order("creado_en", { ascending: false });

  return (
    <div>
      <div className="flex items-baseline justify-between flex-wrap gap-3">
        <h2 className="font-serif text-2xl text-ink font-semibold">Clientes</h2>
      </div>

      <form action={crearCliente} className="mt-4 flex gap-2.5 flex-wrap items-center">
        <input
          name="nombre"
          required
          placeholder="Nombre del cliente"
          className="px-3 py-2 border-[1.5px] border-line rounded text-sm bg-white"
        />
        <input
          name="sector"
          placeholder="Sector"
          className="px-3 py-2 border-[1.5px] border-line rounded text-sm bg-white"
        />
        <button className="bg-accent text-white font-semibold text-[13px] px-3.5 py-2 rounded">
          + Nuevo cliente
        </button>
      </form>

      <div className="mt-5 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
        {(clientes ?? []).map((c) => (
          <Link
            key={c.id}
            href={`/clientes/${c.id}`}
            className="block bg-white border border-line rounded-md px-5 py-4"
          >
            <div className="font-semibold text-ink text-[15px]">{c.nombre}</div>
            <div className="font-mono text-xs text-[#5B6470] mt-1.5">
              {c.sector || "—"}
            </div>
            <div className="text-[12.5px] text-accent font-semibold mt-3">
              Abrir expediente →
            </div>
          </Link>
        ))}
        {(clientes ?? []).length === 0 && (
          <p className="text-[#5B6470] text-sm">
            Aún no hay clientes. Crea el primero con el formulario de arriba.
          </p>
        )}
      </div>
    </div>
  );
}
