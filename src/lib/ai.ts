// Utilidades de servidor para llamar al modelo de IA.
// Nunca se importa desde un componente cliente: usa la clave privada del servidor.

type DocEntrada =
  | { name: string; kind: "pdf"; data: string } // base64
  | { name: string; kind: "image"; mime: string; data: string } // base64
  | { name: string; kind: "text"; data: string };

export type ResultadoIA = {
  estado: "CUMPLE" | "PARCIAL" | "NO_CUMPLE" | "SIN_EVIDENCIA";
  justificacion: string;
  citas: { documento: string; fragmento: string; ubicacion?: string }[];
  recomendacion: string;
};

function bloquesDocumentos(docs: DocEntrada[]) {
  const bloques: any[] = [];
  for (const d of docs) {
    if (d.kind === "pdf") {
      bloques.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: d.data } });
      bloques.push({ type: "text", text: `(El documento anterior es: "${d.name}")` });
    } else if (d.kind === "image") {
      bloques.push({ type: "image", source: { type: "base64", media_type: d.mime, data: d.data } });
      bloques.push({ type: "text", text: `(La imagen anterior es el documento: "${d.name}")` });
    } else {
      bloques.push({ type: "text", text: `=== DOCUMENTO: ${d.name} ===\n${d.data}` });
    }
  }
  return bloques;
}

async function llamarClaude(bloques: any[], maxTokens = 1200) {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: maxTokens,
      messages: [{ role: "user", content: bloques }],
    }),
  });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`Error de la API de Anthropic (${resp.status}): ${t.slice(0, 400)}`);
  }
  const data = await resp.json();
  const texto = (data.content || [])
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("\n");
  return texto;
}

function parsearJSON<T>(texto: string, fallback: T): T {
  const limpio = texto.replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(limpio) as T;
  } catch {
    return fallback;
  }
}

/** Evalúa una subtarea (requisito) contra los documentos aportados. */
export async function evaluarSubtarea(params: {
  titulo: string;
  evidencia?: string | null;
  criterios: string[];
  contextoProceso: string;
  docs: DocEntrada[];
}): Promise<ResultadoIA> {
  const bloques = bloquesDocumentos(params.docs);
  bloques.push({
    type: "text",
    text: `Actúas como auditor en un proceso de "${params.contextoProceso}". Evalúa si la documentación aportada acredita la siguiente tarea.

TAREA: ${params.titulo}
EVIDENCIA ESPERADA: ${params.evidencia || "—"}
CRITERIOS DE VALIDEZ (todos deben cumplirse):
${params.criterios.map((c, i) => `${i + 1}. ${c}`).join("\n")}

Reglas:
- Sé estricto con la validez formal (firmas, fechas, aprobaciones). Si falta un elemento formal, el veredicto es PARCIAL, explicando qué falta.
- Cita textualmente los fragmentos en los que te apoyas, indicando el documento y, si es posible, página/sección.
- Si ningún documento guarda relación con la tarea, el estado es SIN_EVIDENCIA.

Responde ÚNICAMENTE con un JSON válido, sin texto adicional:
{
  "estado": "CUMPLE" | "PARCIAL" | "NO_CUMPLE" | "SIN_EVIDENCIA",
  "justificacion": "explicación breve y precisa",
  "citas": [{ "documento": "nombre", "fragmento": "texto citado", "ubicacion": "" }],
  "recomendacion": "qué debe subsanarse, o vacío si cumple"
}`,
  });

  const texto = await llamarClaude(bloques, 1200);
  return parsearJSON<ResultadoIA>(texto, {
    estado: "SIN_EVIDENCIA",
    justificacion: "No se pudo interpretar la respuesta del motor. Reintenta.",
    citas: [],
    recomendacion: "",
  });
}

export type RiesgoDetectado = {
  riesgo: string;
  categoria: string;
  probabilidad: "Baja" | "Media" | "Alta";
  impacto: "Bajo" | "Medio" | "Alto";
  puntuacion: number;
  mitigacion: string;
};

/** Analiza una matriz de riesgos (texto extraído) y devuelve una lista estructurada. */
export async function analizarMatrizRiesgos(contenidoMatriz: string): Promise<RiesgoDetectado[]> {
  const texto = await llamarClaude(
    [
      {
        type: "text",
        text: `Actúas como consultor de control de riesgos. A continuación tienes el contenido de una matriz de riesgos aportada por el cliente (puede venir en formato tabular volcado a texto).

CONTENIDO:
${contenidoMatriz.slice(0, 20000)}

Identifica cada riesgo y complétalo con tu valoración experta. Responde ÚNICAMENTE con un JSON válido: un array de objetos con este formato:
[{
  "riesgo": "descripción breve del riesgo",
  "categoria": "p.ej. Operacional, Financiero, Cumplimiento, Reputacional, Tecnológico",
  "probabilidad": "Baja" | "Media" | "Alta",
  "impacto": "Bajo" | "Medio" | "Alto",
  "puntuacion": <número 1-9, probabilidad x impacto>,
  "mitigacion": "medida de mitigación recomendada, breve"
}]
Si la matriz no trae riesgos identificables, devuelve un array vacío [].`,
      },
    ],
    2500
  );
  return parsearJSON<RiesgoDetectado[]>(texto, []);
}

/** Redacta el contenido de un plan de auditoría a partir de riesgos previos y comentarios. */
export async function redactarPlanAuditoria(params: {
  clienteNombre: string;
  informesAnteriores: string;
  comentariosAuditor: string;
}): Promise<string> {
  const texto = await llamarClaude(
    [
      {
        type: "text",
        text: `Redacta un plan de auditoría profesional para el cliente "${params.clienteNombre}".

RIESGOS / INFORMES ANTERIORES:
${params.informesAnteriores || "No se han aportado informes anteriores."}

COMENTARIOS DEL AUDITOR:
${params.comentariosAuditor || "Sin comentarios adicionales."}

Estructura el plan con: alcance, áreas de riesgo priorizadas, objetivos de la auditoría, y documentación que se solicitará al cliente. Escribe en español, tono profesional, en texto plano con títulos en mayúsculas (sin markdown). Máximo 400 palabras.`,
      },
    ],
    1200
  );
  return texto.trim();
}

/** Genera el borrador de email solicitando información al cliente, a partir de un plan aprobado. */
export async function redactarEmailSolicitud(params: {
  clienteNombre: string;
  planContenido: string;
}): Promise<{ asunto: string; cuerpo: string }> {
  const texto = await llamarClaude(
    [
      {
        type: "text",
        text: `A partir de este plan de auditoría aprobado para "${params.clienteNombre}":

${params.planContenido}

Redacta un borrador de correo profesional y cordial solicitando al cliente la documentación necesaria para arrancar la auditoría, listando de forma clara qué debe aportar. Responde ÚNICAMENTE con un JSON válido:
{ "asunto": "...", "cuerpo": "..." }
El cuerpo en español, formato de email listo para enviar, sin markdown.`,
      },
    ],
    900
  );
  return parsearJSON(texto, {
    asunto: `Solicitud de documentación · ${params.clienteNombre}`,
    cuerpo: "No se pudo generar el borrador automáticamente. Redáctalo manualmente.",
  });
}
