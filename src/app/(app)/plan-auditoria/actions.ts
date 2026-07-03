"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { redactarPlanAuditoria, redactarEmailSolicitud } from "@/lib/ai";

export async function crearPlan(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const cliente_id = String(formData.get("cliente_id"));
  const informesAnteriores = String(formData.get("informes_anteriores") || "");
  const comentariosAuditor = String(formData.get("comentarios") || "");

  const { data: cliente } = await supabase.from("clientes").select("nombre").eq("id", cliente_id).single();

  const contenido = await redactarPlanAuditoria({
    clienteNombre: cliente?.nombre ?? "Cliente",
    informesAnteriores,
    comentariosAuditor,
  });

  const { data: plan } = await supabase
    .from("planes_auditoria")
    .insert({
      cliente_id,
      propietario: user.id,
      contenido,
      comentarios_auditor: comentariosAuditor || null,
    })
    .select("id")
    .single();

  revalidatePath("/plan-auditoria");
  if (plan) redirect(`/plan-auditoria/${plan.id}`);
}

export async function aprobarPlan(formData: FormData) {
  const supabase = createClient();
  const plan_id = String(formData.get("plan_id"));

  await supabase
    .from("planes_auditoria")
    .update({ estado: "aprobado", aprobado_en: new Date().toISOString() })
    .eq("id", plan_id);

  const { data: plan } = await supabase
    .from("planes_auditoria")
    .select("id, contenido, clientes(nombre)")
    .eq("id", plan_id)
    .single();

  if (plan) {
    const { asunto, cuerpo } = await redactarEmailSolicitud({
      clienteNombre: (plan as any).clientes?.nombre ?? "Cliente",
      planContenido: plan.contenido ?? "",
    });
    await supabase.from("borradores_email").insert({ plan_id, asunto, cuerpo });
  }

  revalidatePath(`/plan-auditoria/${plan_id}`);
}
