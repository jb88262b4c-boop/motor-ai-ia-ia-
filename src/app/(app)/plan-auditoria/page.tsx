import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { crearPlan } from "./actions";

export default async function PlanAuditoriaPage() {
  const supabase = createClient();
  const { data: clientes } = await supabase.from("clientes").select("id, nombre").order("nombre");
  const { data: planes } = await supabase
    .from("planes_auditoria")
    .select("id, estado, creado_en, clientes(nombre)")
    .order("creado_en", { ascending: false });

  return (
    <div>
      <h2 className="font-serif text-2xl text-ink font-semibold">Plan de auditoría</h2>
      <div className="text-[13px] text-[#5B6470] mt-1">
        Genera el plan a partir de riesgos de informes anteriores y comentarios del auditor.
        Al aprobarlo se redacta un borrador de correo para solicitar información al cliente.
      </div>

      <details className="mt-5 bg-white border border-line rounded-md p-5">
        <summary className="font-semibold text-ink text-[15px] cursor-pointer">+ Nuevo plan</summary>
        <form action={crearPlan} className="mt-4 grid gap-3.5 max-w-xl">
          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Cliente</label>
            <select name="cliente_id" required className="px-3 py-2 border-[1.5px] border-line rounded text-sm w-full">
              {(clientes ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Riesgos / informes anteriores</label>
            <textarea name="informes_anteriores" className="px-3 py-2 border-[1.5px] border-line rounded text-sm w-full min-h-[90px]" placeholder="Pega o resume los hallazgos de auditorías anteriores relevantes…" />
          </div>
          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Comentarios del auditor</label>
            <textarea name="comentarios" className="px-3 py-2 border-[1.5px] border-line rounded text-sm w-full min-h-[70px]" placeholder="Puntos que quieres priorizar en este plan…" />
          </div>
          <button className="bg-accent text-white font-semibold text-sm px-4 py-2.5 rounded w-fit">
            Generar plan con IA
          </button>
        </form>
      </details>

      <div className="mt-6 grid gap-2.5">
        {(planes ?? []).map((p: any) => (
          <Link key={p.id} href={`/plan-auditoria/${p.id}`} className="bg-white border border-line rounded-md px-5 py-3.5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-ink text-[14px]">{p.clientes?.nombre}</div>
              <div className="text-[12px] text-[#5B6470] mt-0.5">{new Date(p.creado_en).toLocaleDateString("es-ES")}</div>
            </div>
            <span
              className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded"
              style={{
                color: p.estado === "aprobado" ? "#1E7F5C" : "#B7791F",
                background: p.estado === "aprobado" ? "#E8F4EF" : "#FAF1E0",
              }}
            >
              {p.estado === "aprobado" ? "Aprobado" : "Borrador"}
            </span>
          </Link>
        ))}
        {(planes ?? []).length === 0 && <p className="text-[#5B6470] text-sm">Aún no hay planes creados.</p>}
      </div>
    </div>
  );
}
