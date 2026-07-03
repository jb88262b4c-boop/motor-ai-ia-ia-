# Motor de Auditoría — Fase 2

Plataforma de gestión de auditorías con tres procesos (cumplimiento normativo,
auditoría interna, control de riesgos), bibliotecas editables, CRM por cliente
y planes de auditoría con borrador de correo.

## Novedades de esta fase

- **Bibliotecas editables** desde la web, agrupadas por tipo de proceso.
- **Selector de proceso**: al crear un proceso para un cliente, eliges el tipo
  y las tareas/subtareas que quieres incluir.
- **CRM por cliente**: cada cliente muestra sus procesos con barra de avance.
- **Subida de documentos** por tarea, guardados en Supabase Storage.
- **Motor de IA generalizado**: analiza documentos contra cualquier tarea,
  con citas textuales, y actualiza el estado automáticamente.
- **Control de riesgos**: sube una matriz (.xlsx/.csv), la IA identifica los
  riesgos y genera un Excel de análisis descargable.
- **Plan de auditoría**: generación con IA a partir de riesgos previos y
  comentarios, botón de aprobación, y borrador de correo automático (nunca se
  envía solo — lo copias y lo mandas tú).

## Puesta en marcha

La base de datos de esta fase **ya está aplicada** en tu proyecto de Supabase
(se hizo directamente desde el asistente). Si partes de cero en otro proyecto,
ejecuta primero `supabase/schema.sql` y después `supabase/schema_fase2.sql`.

### Variable de entorno pendiente

Esta fase activa el motor de IA de verdad. En Vercel, añade (o confirma) la
variable:

| Nombre | Valor |
|---|---|
| `ANTHROPIC_API_KEY` | tu clave de console.anthropic.com (empieza por `sk-ant-`) |

Sin ella, todo funciona salvo los botones "Analizar con IA" y "Generar plan".

### Redeploy
Tras subir estos archivos a GitHub, Vercel despliega automáticamente. Si no,
entra en tu proyecto en Vercel y pulsa "Redeploy".

## Siguientes mejoras posibles
- Notificaciones cuando un documento llega y falta analizar.
- Historial de auditorías anteriores vinculado al plan.
- Permisos por usuario del equipo (ahora mismo cada auditor ve sus propios
  clientes; compartir un mismo cliente entre varios usuarios es una mejora
  futura).
