import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aprobarPlan } from "../actions";

export default async function PlanDetalle({ params }: { params: { planId: string } }) {
  const supabase = createClient();
  const { data: plan } = await supabase
    .from("planes_auditoria")
    .select("id, estado, contenido, comentarios_auditor, creado_en, clientes(id, nombre)")
    .eq("id", params.planId)
    .single();
  if (!plan) notFound();

  const { data: borradores } = await supabase
    .from("borradores_email")
    .select("id, asunto, cuerpo, creado_en")
    .eq("plan_id", plan.id)
    .order("creado_en", { ascending: false });

  const cliente = (plan as any).clientes;

  return (
    <div>
      <Link href="/plan-auditoria" className="text-accent text-[13.5px] font-semibold">← Planes de auditoría</Link>
      <div className="flex items-center justify-between mt-3.5 flex-wrap gap-3">
        <h2 className="font-serif text-2xl text-ink font-semibold">{cliente?.nombre}</h2>
        <span
          className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded"
          style={{
            color: plan.estado === "aprobado" ? "#1E7F5C" : "#B7791F",
            background: plan.estado === "aprobado" ? "#E8F4EF" : "#FAF1E0",
          }}
        >
          {plan.estado === "aprobado" ? "Aprobado" : "Borrador"}
        </span>
      </div>

      <div className="mt-5 bg-white border border-line rounded-md p-5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#232A33]">
        {plan.contenido}
      </div>

      {plan.estado === "borrador" && (
        <form action={aprobarPlan} className="mt-4">
          <input type="hidden" name="plan_id" value={plan.id} />
          <button className="bg-ink text-white font-semibold text-sm px-4 py-2.5 rounded">
            Aprobar plan y generar borrador de correo
          </button>
        </form>
      )}

      {(borradores ?? []).length > 0 && (
        <div className="mt-7">
          <div className="font-semibold text-ink text-[15px] mb-2.5">Borrador de correo al cliente</div>
          {(borradores ?? []).map((b: any) => (
            <div key={b.id} className="bg-white border border-line rounded-md p-5 mb-3">
              <div className="text-[13px] text-[#5B6470] mb-1">
                <span className="font-semibold text-ink">Asunto:</span> {b.asunto}
              </div>
              <div className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#232A33] mt-2.5 border-t border-line pt-3">
                {b.cuerpo}
              </div>
              <div className="text-[11.5px] text-[#5B6470] mt-3">
                Copia este texto y envíalo desde tu propio correo. La web no envía correos automáticamente.
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
