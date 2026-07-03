"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { TipoProceso } from "@/lib/types";

export async function crearProyecto(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const cliente_id = String(formData.get("cliente_id"));
  const tipo_proceso = String(formData.get("tipo_proceso")) as TipoProceso;
  const nombre = String(formData.get("nombre") || "").trim();
  const subtareaIds = formData.getAll("subtareas").map(String);

  const { data: proyecto, error } = await supabase
    .from("proyectos")
    .insert({
      cliente_id,
      tipo_proceso,
      nombre: nombre || null,
      propietario: user.id,
    })
    .select("id")
    .single();

  if (error || !proyecto) return;

  if (subtareaIds.length > 0) {
    const { data: subtareas } = await supabase
      .from("biblioteca_subtareas")
      .select("id, titulo")
      .in("id", subtareaIds);

    if (subtareas && subtareas.length > 0) {
      await supabase.from("proyecto_tareas").insert(
        subtareas.map((s) => ({
          proyecto_id: proyecto.id,
          subtarea_id: s.id,
          titulo: s.titulo,
        }))
      );
    }
  }

  revalidatePath(`/clientes/${cliente_id}`);
  redirect(`/clientes/${cliente_id}/proyectos/${proyecto.id}`);
}
