"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { evaluarSubtarea, analizarMatrizRiesgos, type RiesgoDetectado } from "@/lib/ai";
import { labelProceso } from "@/lib/types";
import ExcelJS from "exceljs";

type DocRow = { id: string; nombre: string; ruta_storage: string; tipo: string | null };

async function descargarDocsComoEntradaIA(
  supabase: ReturnType<typeof createClient>,
  docs: DocRow[]
) {
  const entradas = [];
  for (const d of docs) {
    const { data, error } = await supabase.storage.from("documentos").download(d.ruta_storage);
    if (error || !data) continue;
    const buffer = Buffer.from(await data.arrayBuffer());
    const esPdf = d.tipo === "application/pdf";
    const esImg = !!d.tipo && d.tipo.startsWith("image/");
    if (esPdf) {
      entradas.push({ name: d.nombre, kind: "pdf" as const, data: buffer.toString("base64") });
    } else if (esImg) {
      entradas.push({ name: d.nombre, kind: "image" as const, mime: d.tipo!, data: buffer.toString("base64") });
    } else {
      entradas.push({ name: d.nombre, kind: "text" as const, data: buffer.toString("utf-8") });
    }
  }
  return entradas;
}

/** Ejecuta el motor de IA sobre una tarea concreta del proyecto (cumplimiento / auditoría interna). */
export async function analizarProyectoTarea(formData: FormData) {
  const supabase = createClient();
  const proyecto_tarea_id = String(formData.get("proyecto_tarea_id"));
  const cliente_id = String(formData.get("cliente_id"));
  const proyecto_id = String(formData.get("proyecto_id"));
  const tipo_proceso = String(formData.get("tipo_proceso"));

  const { data: pt } = await supabase
    .from("proyecto_tareas")
    .select("id, titulo, subtarea_id, biblioteca_subtareas(evidencia, criterios)")
    .eq("id", proyecto_tarea_id)
    .single();
  if (!pt) return;

  const { data: docs } = await supabase
    .from("documentos")
    .select("id, nombre, ruta_storage, tipo")
    .eq("proyecto_tarea_id", proyecto_tarea_id);

  if (!docs || docs.length === 0) return;

  const entradas = await descargarDocsComoEntradaIA(supabase, docs as DocRow[]);
  const sub = (pt as any).biblioteca_subtareas;

  const resultado = await evaluarSubtarea({
    titulo: pt.titulo,
    evidencia: sub?.evidencia ?? null,
    criterios: Array.isArray(sub?.criterios) ? sub.criterios : [],
    contextoProceso: labelProceso(tipo_proceso as any),
    docs: entradas,
  });

  // Guardar resultado (se asocia a una "auditoria" contenedora ligera, una por ejecución)
  const { data: auditoria } = await supabase
    .from("auditorias")
    .insert({ cliente_id, propietario: (await supabase.auth.getUser()).data.user?.id })
    .select("id")
    .single();

  if (auditoria) {
    await supabase.from("resultados").insert({
      auditoria_id: auditoria.id,
      proyecto_tarea_id,
      estado: resultado.estado,
      justificacion: resultado.justificacion,
      citas: resultado.citas,
      recomendacion: resultado.recomendacion,
    });
  }

  const nuevoEstado = resultado.estado === "CUMPLE" ? "hecho" : "en_curso";
  await supabase.from("proyecto_tareas").update({ estado: nuevoEstado, actualizado_en: new Date().toISOString() }).eq("id", proyecto_tarea_id);

  revalidatePath(`/clientes/${cliente_id}/proyectos/${proyecto_id}`);
}

export async function marcarEstadoTarea(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("proyecto_tarea_id"));
  const estado = String(formData.get("estado"));
  const cliente_id = String(formData.get("cliente_id"));
  const proyecto_id = String(formData.get("proyecto_id"));
  await supabase.from("proyecto_tareas").update({ estado, actualizado_en: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/clientes/${cliente_id}/proyectos/${proyecto_id}`);
}

/** Sube un documento (ya almacenado en Storage por el cliente) y lo vincula a la tarea. */
export async function registrarDocumento(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const proyecto_id = String(formData.get("proyecto_id"));
  const proyecto_tarea_id = String(formData.get("proyecto_tarea_id") || "") || null;
  const cliente_id = String(formData.get("cliente_id"));
  const nombre = String(formData.get("nombre"));
  const ruta_storage = String(formData.get("ruta_storage"));
  const tipo = String(formData.get("tipo") || "");

  await supabase.from("documentos").insert({
    cliente_id,
    proyecto_id,
    proyecto_tarea_id,
    nombre,
    ruta_storage,
    tipo,
    propietario: user.id,
  });

  revalidatePath(`/clientes/${cliente_id}/proyectos/${proyecto_id}`);
}

/** Control de riesgos: analiza la matriz subida y genera un Excel descargable. */
export async function analizarMatriz(formData: FormData) {
  const supabase = createClient();
  const matriz_id = String(formData.get("matriz_id"));
  const cliente_id = String(formData.get("cliente_id"));
  const proyecto_id = String(formData.get("proyecto_id"));

  const { data: matriz } = await supabase
    .from("matrices_riesgo")
    .select("id, nombre_archivo, ruta_storage")
    .eq("id", matriz_id)
    .single();
  if (!matriz) return;

  await supabase.from("matrices_riesgo").update({ estado: "analizando" }).eq("id", matriz_id);

  try {
    const { data: archivo, error } = await supabase.storage.from("documentos").download(matriz.ruta_storage);
    if (error || !archivo) throw new Error("No se pudo descargar la matriz");

    const buffer = Buffer.from(await archivo.arrayBuffer());
    let contenidoTexto = "";

    if (matriz.nombre_archivo.toLowerCase().endsWith(".xlsx")) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buffer as any);
      wb.worksheets.forEach((ws) => {
        contenidoTexto += `Hoja: ${ws.name}\n`;
        ws.eachRow((row) => {
          contenidoTexto += row.values && Array.isArray(row.values) ? row.values.slice(1).join(" | ") + "\n" : "";
        });
      });
    } else {
      contenidoTexto = buffer.toString("utf-8");
    }

    const riesgos: RiesgoDetectado[] = await analizarMatrizRiesgos(contenidoTexto);

    // Generar Excel de salida
    const wbOut = new ExcelJS.Workbook();
    const ws = wbOut.addWorksheet("Análisis de riesgos");
    ws.columns = [
      { header: "Riesgo", key: "riesgo", width: 40 },
      { header: "Categoría", key: "categoria", width: 18 },
      { header: "Probabilidad", key: "probabilidad", width: 14 },
      { header: "Impacto", key: "impacto", width: 12 },
      { header: "Puntuación", key: "puntuacion", width: 12 },
      { header: "Mitigación recomendada", key: "mitigacion", width: 45 },
    ];
    ws.getRow(1).font = { bold: true };
    riesgos.forEach((r) => ws.addRow(r));

    const outBuffer = await wbOut.xlsx.writeBuffer();
    const rutaSalida = `analisis-riesgos/${proyecto_id}/${Date.now()}-${matriz.nombre_archivo.replace(/\.[^.]+$/, "")}-analizado.xlsx`;

    await supabase.storage.from("documentos").upload(rutaSalida, outBuffer as any, {
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      upsert: true,
    });

    await supabase
      .from("matrices_riesgo")
      .update({ estado: "listo", analisis: riesgos, ruta_excel_generado: rutaSalida })
      .eq("id", matriz_id);
  } catch (e) {
    await supabase.from("matrices_riesgo").update({ estado: "error" }).eq("id", matriz_id);
  }

  revalidatePath(`/clientes/${cliente_id}/proyectos/${proyecto_id}`);
}

export async function registrarMatriz(formData: FormData) {
  const supabase = createClient();
  const proyecto_id = String(formData.get("proyecto_id"));
  const cliente_id = String(formData.get("cliente_id"));
  const nombre_archivo = String(formData.get("nombre_archivo"));
  const ruta_storage = String(formData.get("ruta_storage"));

  await supabase.from("matrices_riesgo").insert({ proyecto_id, nombre_archivo, ruta_storage });
  revalidatePath(`/clientes/${cliente_id}/proyectos/${proyecto_id}`);
}

export async function urlDescargaExcel(ruta: string) {
  "use server";
  const supabase = createClient();
  const { data } = await supabase.storage.from("documentos").createSignedUrl(ruta, 60 * 10);
  return data?.signedUrl ?? null;
}
