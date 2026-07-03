"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

export function SubirDocumento({
  proyectoId,
  proyectoTareaId,
  clienteId,
  onGuardado,
  esMatriz,
}: {
  proyectoId: string;
  proyectoTareaId?: string;
  clienteId: string;
  onGuardado: (info: { nombre: string; ruta_storage: string; tipo: string }) => Promise<void>;
  esMatriz?: boolean;
}) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  const subir = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSubiendo(true);
    setError("");
    const supabase = createClient();

    for (const file of Array.from(files)) {
      const ruta = `${proyectoId}/${proyectoTareaId || "matrices"}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("documentos").upload(ruta, file, {
        contentType: file.type || "application/octet-stream",
      });
      if (upErr) {
        setError(`Error subiendo "${file.name}": ${upErr.message}`);
        continue;
      }
      await onGuardado({ nombre: file.name, ruta_storage: ruta, tipo: file.type });
    }
    setSubiendo(false);
  };

  return (
    <div>
      <input
        type="file"
        multiple={!esMatriz}
        accept={esMatriz ? ".xlsx,.csv,.txt" : ".pdf,.txt,.md,.csv,image/*"}
        disabled={subiendo}
        onChange={(e) => {
          const files = e.target.files;
          e.target.value = "";
          startTransition(() => {
            subir(files);
          });
        }}
        className="text-[13px]"
      />
      {subiendo && <div className="text-[12.5px] text-[#5B6470] mt-1.5">Subiendo…</div>}
      {error && <div className="text-[12.5px] text-nocumple mt-1.5">{error}</div>}
    </div>
  );
}
