import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ESTADOS_TAREA, VEREDICTOS, labelProceso } from "@/lib/types";
import { analizarProyectoTarea, marcarEstadoTarea, analizarMatriz, urlDescargaExcel } from "./actions";
import { PanelDocumentos, PanelMatriz } from "./panel";

export default async function ProyectoDetalle({
  params,
}: {
  params: { id: string; proyectoId: string };
}) {
  const supabase = createClient();

  const { data: proyecto } = await supabase
    .from("proyectos")
    .select("id, tipo_proceso, nombre, cliente_id, clientes(nombre)")
    .eq("id", params.proyectoId)
    .single();
  if (!proyecto) notFound();

  const { data: tareas } = await supabase
    .from("proyecto_tareas")
    .select("id, titulo, estado, documentos(id, nombre), resultados(estado, justificacion, citas, recomendacion)")
    .eq("proyecto_id", params.proyectoId)
    .order("actualizado_en", { ascending: false });

  const esRiesgos = proyecto.tipo_proceso === "control_riesgos";

  const { data: matrices } = esRiesgos
    ? await supabase
        .from("matrices_riesgo")
        .select("id, nombre_archivo, estado, analisis, ruta_excel_generado")
        .eq("proyecto_id", params.proyectoId)
        .order("creado_en", { ascending: false })
    : { data: [] as any[] };

  const clienteNombre = (proyecto as any).clientes?.nombre ?? "";

  return (
    <div>
      <Link href={`/clientes/${params.id}`} className="text-accent text-[13.5px] font-semibold">
        ← {clienteNombre}
      </Link>
      <h2 className="font-serif text-2xl text-ink font-semibold mt-3.5">
        {proyecto.nombre || labelProceso(proyecto.tipo_proceso)}
      </h2>
      <div className="font-mono text-xs text-[#5B6470] mt-1">{labelProceso(proyecto.tipo_proceso)}</div>

      {esRiesgos ? (
        <div className="mt-6 bg-white border border-line rounded-md p-5">
          <div className="font-semibold text-ink mb-1">Matriz de riesgos</div>
          <p className="text-[13px] text-[#5B6470] mb-3">
            Sube la matriz (.xlsx, .csv o .txt). La IA identificará los riesgos y generará un
            Excel de análisis descargable.
          </p>
          <PanelMatriz proyectoId={proyecto.id} clienteId={params.id} />

          <div className="mt-5 grid gap-3">
            {(matrices ?? []).map((m: any) => (
              <div key={m.id} className="border border-line rounded-md px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13.5px] font-medium text-ink">{m.nombre_archivo}</div>
                  <div className="text-[12px] text-[#5B6470] mt-0.5">
                    Estado: {m.estado === "listo" ? "Análisis listo" : m.estado === "analizando" ? "Analizando…" : m.estado === "error" ? "Error en el análisis" : "Pendiente de analizar"}
                    {Array.isArray(m.analisis) && m.estado === "listo" && ` · ${m.analisis.length} riesgos identificados`}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {m.estado === "pendiente" && (
                    <form action={analizarMatriz}>
                      <input type="hidden" name="matriz_id" value={m.id} />
                      <input type="hidden" name="cliente_id" value={params.id} />
                      <input type="hidden" name="proyecto_id" value={proyecto.id} />
                      <button className="bg-accent text-white text-[12.5px] font-semibold px-3 py-1.5 rounded">
                        Analizar con IA
                      </button>
                    </form>
                  )}
                  {m.estado === "listo" && m.ruta_excel_generado && (
                    <DescargaExcel ruta={m.ruta_excel_generado} />
                  )}
                </div>
              </div>
            ))}
            {(matrices ?? []).length === 0 && (
              <p className="text-[#5B6470] text-sm">Aún no se ha subido ninguna matriz.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {(tareas ?? []).map((t: any) => {
            const estado = ESTADOS_TAREA[t.estado as keyof typeof ESTADOS_TAREA];
            const ultimoResultado = Array.isArray(t.resultados) && t.resultados.length > 0 ? t.resultados[t.resultados.length - 1] : null;
            const ver = ultimoResultado ? VEREDICTOS[ultimoResultado.estado as keyof typeof VEREDICTOS] : null;
            return (
              <div key={t.id} className="bg-white border border-line rounded-md p-5">
                <div className="flex justify-between items-start gap-3 flex-wrap">
                  <div className="font-semibold text-ink text-[14.5px]">{t.titulo}</div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded"
                      style={{ color: estado.color, background: estado.bg }}
                    >
                      {estado.label}
                    </span>
                    <form action={marcarEstadoTarea}>
                      <input type="hidden" name="proyecto_tarea_id" value={t.id} />
                      <input type="hidden" name="cliente_id" value={params.id} />
                      <input type="hidden" name="proyecto_id" value={proyecto.id} />
                      <select
                        name="estado"
                        defaultValue={t.estado}
                        className="text-[12px] border border-line rounded px-1.5 py-1"
                        onChange={(e) => e.currentTarget.form?.requestSubmit()}
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="en_curso">En curso</option>
                        <option value="hecho">Hecho</option>
                      </select>
                    </form>
                  </div>
                </div>

                <div className="mt-3">
                  <PanelDocumentos proyectoId={proyecto.id} proyectoTareaId={t.id} clienteId={params.id} />
                </div>

                {Array.isArray(t.documentos) && t.documentos.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {t.documentos.map((d: any) => (
                      <span key={d.id} className="font-mono text-[11.5px] bg-paper border border-line rounded px-2 py-1">
                        {d.nombre}
                      </span>
                    ))}
                  </div>
                )}

                {Array.isArray(t.documentos) && t.documentos.length > 0 && (
                  <form action={analizarProyectoTarea} className="mt-3">
                    <input type="hidden" name="proyecto_tarea_id" value={t.id} />
                    <input type="hidden" name="cliente_id" value={params.id} />
                    <input type="hidden" name="proyecto_id" value={proyecto.id} />
                    <input type="hidden" name="tipo_proceso" value={proyecto.tipo_proceso} />
                    <button className="bg-ink text-white text-[12.5px] font-semibold px-3.5 py-1.5 rounded">
                      Analizar con IA
                    </button>
                  </form>
                )}

                {ultimoResultado && ver && (
                  <div className="mt-3.5 border-l-4 rounded pl-3.5 py-2" style={{ borderColor: ver.color, background: ver.bg }}>
                    <span className="text-[11px] font-semibold uppercase" style={{ color: ver.color }}>{ver.label}</span>
                    <p className="text-[13px] text-[#232A33] mt-1">{ultimoResultado.justificacion}</p>
                    {Array.isArray(ultimoResultado.citas) && ultimoResultado.citas.map((c: any, i: number) => (
                      <div key={i} className="text-[12px] font-mono text-[#5B6470] mt-1.5 border-l-2 border-accent pl-2">
                        "{c.fragmento}" — {c.documento}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {(tareas ?? []).length === 0 && (
            <p className="text-[#5B6470] text-sm">Este proceso no tiene tareas asignadas.</p>
          )}
        </div>
      )}
    </div>
  );
}

async function DescargaExcel({ ruta }: { ruta: string }) {
  const url = await urlDescargaExcel(ruta);
  if (!url) return null;
  return (
    <a
      href={url}
      className="bg-cumple text-white text-[12.5px] font-semibold px-3 py-1.5 rounded inline-block"
    >
      Descargar Excel
    </a>
  );
}
