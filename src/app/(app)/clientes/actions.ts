"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function crearCliente(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const nombre = String(formData.get("nombre") || "").trim();
  const sector = String(formData.get("sector") || "").trim();
  if (!nombre) return;

  await supabase.from("clientes").insert({
    nombre,
    sector: sector || null,
    propietario: user.id,
  });
  revalidatePath("/clientes");
}
