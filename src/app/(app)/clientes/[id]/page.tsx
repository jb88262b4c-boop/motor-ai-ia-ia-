import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROCESOS, ESTADOS_TAREA, labelProceso } from "@/lib/types";
import { crearProyecto } from "./actions";

export default async function ClienteDetalle({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("id, nombre, sector")
    .eq("id", params.id)
    .single();
  if (!cliente) notFound();

  const { data: proyectos } = await supabase
    .from("proyectos")
    .select("id, tipo_proceso, nombre, creado_en, proyecto_tareas(estado)")
    .eq("cliente_id", params.id)
    .order("creado_en", { ascending: false });

  const { data: biblioteca } = await supabase
    .from("biblioteca_tareas")
    .select("id, tipo_proceso, titulo, biblioteca_subtareas(id, titulo)")
    .order("orden", { ascending: true });

  return (
    <div>
      <Link href="/clientes" className="text-accent text-[13.5px] font-semibold">← Clientes</Link>
      <h2 className="font-serif text-2xl text-ink font-semibold mt-3.5">{cliente.nombre}</h2>
      <div className="font-mono text-xs text-[#5B6470] mt-1">{cliente.sector || "—"}</div>

      {/* Panel CRM: proyectos en curso */}
      <div className="mt-6">
        <div className="font-semibold text-ink text-[15px] mb-2.5">Procesos de este cliente</div>
        <div className="grid gap-2.5">
          {(proyectos ?? []).map((p: any) => {
            const total = p.proyecto_tareas?.length ?? 0;
            const hechas = p.proyecto_tareas?.filter((t: any) => t.estado === "hecho").length ?? 0;
            const pct = total > 0 ? Math.round((hechas / total) * 100) : 0;
            return (
              <Link
                key={p.id}
                href={`/clientes/${cliente.id}/proyectos/${p.id}`}
                className="bg-white border border-line rounded-md px-5 py-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="font-semibold text-ink text-[14.5px]">
                    {p.nombre || labelProceso(p.tipo_proceso)}
                  </div>
                  <div className="text-[12px] text-[#5B6470] mt-1">{labelProceso(p.tipo_proceso)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32 h-2 bg-line rounded-full overflow-hidden">
                    <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-[11.5px] text-[#5B6470] w-16 text-right">
                    {hechas}/{total} hechas
                  </span>
                </div>
              </Link>
            );
          })}
          {(proyectos ?? []).length === 0 && (
            <p className="text-[#5B6470] text-sm">Este cliente aún no tiene procesos abiertos.</p>
          )}
        </div>
      </div>

      {/* Nuevo proceso */}
      <details className="mt-7 bg-white border border-line rounded-md p-5">
        <summary className="font-semibold text-ink text-[15px] cursor-pointer">+ Iniciar nuevo proceso</summary>
        <form action={crearProyecto} className="mt-4 grid gap-4">
          <input type="hidden" name="cliente_id" value={cliente.id} />

          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Tipo de proceso</label>
            <select name="tipo_proceso" id="tipo_proceso_select" className="px-3 py-2 border-[1.5px] border-line rounded text-sm w-full max-w-sm">
              {PROCESOS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[13px] font-semibold mb-1.5">Nombre del proceso (opcional)</label>
            <input name="nombre" placeholder="p.ej. Auditoría PBCyFT 2026" className="px-3 py-2 border-[1.5px] border-line rounded text-sm w-full max-w-sm" />
          </div>

          <div>
            <label className="block text-[13px] font-semibold mb-2">Tareas y subtareas a incluir</label>
            <div className="grid gap-3">
              {PROCESOS.map((proc) => {
                const tareasProc = (biblioteca ?? []).filter((t: any) => t.tipo_proceso === proc.id);
                if (tareasProc.length === 0) return null;
                return (
                  <div key={proc.id} data-proceso-grupo={proc.id} className="proceso-grupo" style={{ display: "none" }}>
                    {tareasProc.map((t: any) => (
                      <div key={t.id} className="mb-2.5">
                        <div className="text-[13px] font-semibold text-ink mb-1">{t.titulo}</div>
                        {(t.biblioteca_subtareas ?? []).map((s: any) => (
                          <label key={s.id} className="flex items-center gap-2 text-[13px] text-[#232A33] py-0.5 pl-2">
                            <input type="checkbox" name="subtareas" value={s.id} defaultChecked />
                            {s.titulo}
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          <button className="bg-accent text-white font-semibold text-sm px-4 py-2.5 rounded w-fit">
            Crear proceso
          </button>
        </form>

        {/* Mostrar/ocultar grupo de tareas según el proceso elegido, sin JS de framework */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var sel = document.getElementById('tipo_proceso_select');
                if (!sel) return;
                function actualizar() {
                  document.querySelectorAll('.proceso-grupo').forEach(function(el) {
                    el.style.display = el.getAttribute('data-proceso-grupo') === sel.value ? 'block' : 'none';
                  });
                }
                sel.addEventListener('change', actualizar);
                actualizar();
              })();
            `,
          }}
        />
      </details>
    </div>
  );
}
