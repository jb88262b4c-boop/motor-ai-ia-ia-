"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TipoProceso } from "@/lib/types";

export async function crearTarea(formData: FormData) {
  const supabase = createClient();
  const tipo_proceso = String(formData.get("tipo_proceso")) as TipoProceso;
  const titulo = String(formData.get("titulo") || "").trim();
  const referencia = String(formData.get("referencia") || "").trim();
  const descripcion = String(formData.get("descripcion") || "").trim();
  if (!titulo) return;

  await supabase.from("biblioteca_tareas").insert({
    tipo_proceso,
    titulo,
    referencia: referencia || null,
    descripcion: descripcion || null,
    orden: 999,
  });
  revalidatePath("/biblioteca");
}

export async function eliminarTarea(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id"));
  await supabase.from("biblioteca_tareas").delete().eq("id", id);
  revalidatePath("/biblioteca");
}

export async function crearSubtarea(formData: FormData) {
  const supabase = createClient();
  const tarea_id = String(formData.get("tarea_id"));
  const titulo = String(formData.get("titulo") || "").trim();
  const evidencia = String(formData.get("evidencia") || "").trim();
  const criteriosRaw = String(formData.get("criterios") || "");
  const criterios = criteriosRaw.split("\n").map((c) => c.trim()).filter(Boolean);
  if (!titulo) return;

  await supabase.from("biblioteca_subtareas").insert({
    tarea_id,
    titulo,
    evidencia: evidencia || null,
    criterios,
    orden: 999,
  });
  revalidatePath("/biblioteca");
}

export async function eliminarSubtarea(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id"));
  await supabase.from("biblioteca_subtareas").delete().eq("id", id);
  revalidatePath("/biblioteca");
}
