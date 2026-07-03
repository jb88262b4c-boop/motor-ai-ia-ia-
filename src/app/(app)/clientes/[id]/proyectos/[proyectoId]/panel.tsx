"use client";

import { useTransition } from "react";
import { SubirDocumento } from "./uploader";
import { registrarDocumento, registrarMatriz } from "./actions";

export function PanelDocumentos({
  proyectoId,
  proyectoTareaId,
  clienteId,
}: {
  proyectoId: string;
  proyectoTareaId: string;
  clienteId: string;
}) {
  const [, startTransition] = useTransition();

  return (
    <SubirDocumento
      proyectoId={proyectoId}
      proyectoTareaId={proyectoTareaId}
      clienteId={clienteId}
      onGuardado={async (info) => {
        const fd = new FormData();
        fd.set("proyecto_id", proyectoId);
        fd.set("proyecto_tarea_id", proyectoTareaId);
        fd.set("cliente_id", clienteId);
        fd.set("nombre", info.nombre);
        fd.set("ruta_storage", info.ruta_storage);
        fd.set("tipo", info.tipo);
        await registrarDocumento(fd);
      }}
    />
  );
}

export function PanelMatriz({ proyectoId, clienteId }: { proyectoId: string; clienteId: string }) {
  return (
    <SubirDocumento
      proyectoId={proyectoId}
      clienteId={clienteId}
      esMatriz
      onGuardado={async (info) => {
        const fd = new FormData();
        fd.set("proyecto_id", proyectoId);
        fd.set("cliente_id", clienteId);
        fd.set("nombre_archivo", info.nombre);
        fd.set("ruta_storage", info.ruta_storage);
        await registrarMatriz(fd);
      }}
    />
  );
}
