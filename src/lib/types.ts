export type TipoProceso =
  | "cumplimiento_normativo"
  | "auditoria_interna"
  | "control_riesgos";

export const PROCESOS: { id: TipoProceso; label: string; descripcion: string }[] = [
  {
    id: "cumplimiento_normativo",
    label: "Cumplimiento normativo",
    descripcion: "Verifica documentación del cliente contra requisitos normativos.",
  },
  {
    id: "auditoria_interna",
    label: "Auditoría interna",
    descripcion: "Revisa procesos internos contra checklist de auditoría.",
  },
  {
    id: "control_riesgos",
    label: "Control de riesgos",
    descripcion: "Analiza una matriz de riesgos y genera un informe en Excel.",
  },
];

export function labelProceso(t: TipoProceso) {
  return PROCESOS.find((p) => p.id === t)?.label ?? t;
}

export type EstadoTarea = "pendiente" | "en_curso" | "hecho";

export const ESTADOS_TAREA: Record<EstadoTarea, { label: string; color: string; bg: string }> = {
  pendiente: { label: "Pendiente", color: "#6B7280", bg: "#EFF1F3" },
  en_curso: { label: "En curso", color: "#B7791F", bg: "#FAF1E0" },
  hecho: { label: "Hecho", color: "#1E7F5C", bg: "#E8F4EF" },
};

export type Veredicto = "CUMPLE" | "PARCIAL" | "NO_CUMPLE" | "SIN_EVIDENCIA";

export const VEREDICTOS: Record<Veredicto, { label: string; color: string; bg: string }> = {
  CUMPLE: { label: "Cumple", color: "#1E7F5C", bg: "#E8F4EF" },
  PARCIAL: { label: "Cumple parcialmente", color: "#B7791F", bg: "#FAF1E0" },
  NO_CUMPLE: { label: "No cumple", color: "#A93030", bg: "#F9EAEA" },
  SIN_EVIDENCIA: { label: "Sin evidencia", color: "#6B7280", bg: "#EFF1F3" },
};
