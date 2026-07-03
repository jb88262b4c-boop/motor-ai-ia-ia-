import { createClient } from "@/lib/supabase/server";
import { PROCESOS, type TipoProceso } from "@/lib/types";
import { crearTarea, eliminarTarea, crearSubtarea, eliminarSubtarea } from "./actions";

export default async function BibliotecaPage({
  searchParams,
}: {
  searchParams: { proceso?: string };
}) {
  const procesoActivo = (searchParams.proceso as TipoProceso) || "cumplimiento_normativo";
  const supabase = createClient();

  const { data: tareas } = await supabase
    .from("biblioteca_tareas")
    .select("id, orden, titulo, referencia, descripcion, biblioteca_subtareas(id, orden, titulo, evidencia, criterios)")
    .eq("tipo_proceso", procesoActivo)
    .order("orden", { ascending: true });

  return (
    <div>
      <h2 className="font-serif text-2xl text-ink font-semibold">Bibliotecas</h2>
      <div className="text-[13px] text-[#5B6470] mt-1">
        Tareas y subtareas que se aplican en cada tipo de proceso. Edítalas aquí y estarán
        disponibles al crear proyectos para tus clientes.
      </div>

      <div className="flex gap-2 mt-5 border-b border-line">
        {PROCESOS.map((p) => (
          <a
            key={p.id}
            href={`/biblioteca?proceso=${p.id}`}
            className={`px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px ${
              procesoActivo === p.id
                ? "border-accent text-accent"
                : "border-transparent text-[#5B6470]"
            }`}
          >
            {p.label}
          </a>
        ))}
      </div>

      <form action={crearTarea} className="mt-5 bg-white border border-line rounded-md p-4 flex flex-wrap gap-2 items-start">
        <input type="hidden" name="tipo_proceso" value={procesoActivo} />
        <input name="titulo" required placeholder="Título de la tarea" className="px-3 py-2 border-[1.5px] border-line rounded text-sm flex-1 min-w-[200px]" />
        <input name="referencia" placeholder="Referencia (opcional)" className="px-3 py-2 border-[1.5px] border-line rounded text-sm w-48" />
        <input name="descripcion" placeholder="Descripción / evidencia esperada" className="px-3 py-2 border-[1.5px] border-line rounded text-sm flex-1 min-w-[200px]" />
        <button className="bg-accent text-white font-semibold text-[13px] px-3.5 py-2 rounded">+ Tarea</button>
      </form>

      <div className="mt-5 grid gap-4">
        {(tareas ?? []).map((t: any) => (
          <div key={t.id} className="bg-white border border-line rounded-md p-5">
            <div className="flex justify-between items-baseline gap-3">
              <div>
                <span className="font-semibold text-ink text-[15px]">{t.titulo}</span>
                {t.referencia && (
                  <span className="font-mono text-[11.5px] text-[#5B6470] ml-2.5">{t.referencia}</span>
                )}
              </div>
              <form action={eliminarTarea}>
                <input type="hidden" name="id" value={t.id} />
                <button className="text-[12px] text-[#5B6470]">Eliminar tarea</button>
              </form>
            </div>
            {t.descripcion && <div className="text-[13px] text-[#5B6470] mt-1.5">{t.descripcion}</div>}

            <div className="mt-3.5 pl-4 border-l-2 border-line grid gap-2.5">
              {(t.biblioteca_subtareas ?? []).map((s: any) => (
                <div key={s.id} className="flex justify-between items-start gap-3 bg-paper rounded px-3 py-2.5">
                  <div>
                    <div className="text-[13.5px] font-medium text-ink">{s.titulo}</div>
                    {s.evidencia && <div className="text-[12.5px] text-[#5B6470] mt-0.5">{s.evidencia}</div>}
                    {Array.isArray(s.criterios) && s.criterios.length > 0 && (
                      <ul className="text-[12px] text-[#5B6470] mt-1 list-disc pl-4">
                        {s.criterios.map((c: string, i: number) => <li key={i}>{c}</li>)}
                      </ul>
                    )}
                  </div>
                  <form action={eliminarSubtarea}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="text-[11.5px] text-[#5B6470] shrink-0">Eliminar</button>
                  </form>
                </div>
              ))}

              <details className="mt-1">
                <summary className="text-[12.5px] text-accent font-semibold cursor-pointer">+ Añadir subtarea</summary>
                <form action={crearSubtarea} className="mt-2.5 grid gap-2">
                  <input type="hidden" name="tarea_id" value={t.id} />
                  <input name="titulo" required placeholder="Título de la subtarea" className="px-3 py-2 border-[1.5px] border-line rounded text-sm" />
                  <input name="evidencia" placeholder="Evidencia esperada" className="px-3 py-2 border-[1.5px] border-line rounded text-sm" />
                  <textarea name="criterios" placeholder="Criterios de validez (uno por línea)" className="px-3 py-2 border-[1.5px] border-line rounded text-sm min-h-[70px]" />
                  <button className="bg-ink text-white font-semibold text-[12.5px] px-3 py-1.5 rounded w-fit">Guardar subtarea</button>
                </form>
              </details>
            </div>
          </div>
        ))}
        {(tareas ?? []).length === 0 && (
          <p className="text-[#5B6470] text-sm">
            No hay tareas en esta biblioteca todavía. Añade la primera arriba.
          </p>
        )}
      </div>
    </div>
  );
}
