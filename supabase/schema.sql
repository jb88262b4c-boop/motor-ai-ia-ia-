-- ============================================================
--  MOTOR DE AUDITORÍA · Esquema de base de datos (Supabase)
--  Ejecuta este archivo completo en: Supabase > SQL Editor
-- ============================================================

-- ---------- CLIENTES ----------
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  sector text,
  propietario uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

-- ---------- BIBLIOTECA DE REQUISITOS ----------
create table if not exists public.requisitos (
  id uuid primary key default gen_random_uuid(),
  orden int not null default 0,
  titulo text not null,
  referencia text,
  evidencia text,
  criterios jsonb not null default '[]'::jsonb,
  creado_en timestamptz not null default now()
);

-- ---------- DOCUMENTOS (Fase 3) ----------
create table if not exists public.documentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  nombre text not null,
  ruta_storage text not null,
  tipo text,
  propietario uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

-- ---------- AUDITORÍAS Y RESULTADOS (Fase 4) ----------
create table if not exists public.auditorias (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  propietario uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

create table if not exists public.resultados (
  id uuid primary key default gen_random_uuid(),
  auditoria_id uuid not null references public.auditorias (id) on delete cascade,
  requisito_id uuid references public.requisitos (id) on delete set null,
  estado text not null check (estado in ('CUMPLE','PARCIAL','NO_CUMPLE','SIN_EVIDENCIA')),
  justificacion text,
  citas jsonb not null default '[]'::jsonb,
  recomendacion text
);

-- ============================================================
--  SEGURIDAD A NIVEL DE FILA (RLS)
--  Cada auditor solo ve y gestiona sus propios datos.
-- ============================================================
alter table public.clientes    enable row level security;
alter table public.documentos  enable row level security;
alter table public.auditorias  enable row level security;
alter table public.resultados  enable row level security;
alter table public.requisitos  enable row level security;

-- Clientes: solo el propietario
drop policy if exists "clientes_propios" on public.clientes;
create policy "clientes_propios" on public.clientes
  for all using (auth.uid() = propietario)
  with check (auth.uid() = propietario);

-- Documentos: solo el propietario
drop policy if exists "documentos_propios" on public.documentos;
create policy "documentos_propios" on public.documentos
  for all using (auth.uid() = propietario)
  with check (auth.uid() = propietario);

-- Auditorías: solo el propietario
drop policy if exists "auditorias_propias" on public.auditorias;
create policy "auditorias_propias" on public.auditorias
  for all using (auth.uid() = propietario)
  with check (auth.uid() = propietario);

-- Resultados: accesibles si la auditoría es del usuario
drop policy if exists "resultados_propios" on public.resultados;
create policy "resultados_propios" on public.resultados
  for all using (
    exists (
      select 1 from public.auditorias a
      where a.id = resultados.auditoria_id and a.propietario = auth.uid()
    )
  );

-- Requisitos: biblioteca compartida, lectura para cualquier usuario autenticado
drop policy if exists "requisitos_lectura" on public.requisitos;
create policy "requisitos_lectura" on public.requisitos
  for select using (auth.role() = 'authenticated');

-- ============================================================
--  CARGA INICIAL: requisitos de PBCyFT
-- ============================================================
insert into public.requisitos (orden, titulo, referencia, evidencia, criterios) values
(1, 'Manual de prevención de BC/FT aprobado', 'Art. 26 Ley 10/2010',
 'Manual de procedimientos y acta de aprobación por el órgano de administración.',
 '["El manual existe y cubre diligencia debida, comunicación y conservación","Consta aprobación expresa por el órgano de administración","El acta o documento de aprobación está firmado","El documento está fechado y la versión es identificable"]'::jsonb),
(2, 'Nombramiento de representante ante el SEPBLAC', 'Art. 26 ter Ley 10/2010',
 'Acta de nombramiento y comunicación al SEPBLAC.',
 '["Consta nombramiento formal del representante (nombre y cargo)","El acta de nombramiento está firmada","Existe evidencia de comunicación o propuesta al SEPBLAC"]'::jsonb),
(3, 'Formación anual en PBCyFT aprobada', 'Art. 29 Ley 10/2010',
 'Plan de formación aprobado por el órgano competente y actas o certificados de asistencia.',
 '["Existe una acción formativa en PBCyFT identificable (contenido y fecha)","Consta aprobación por el órgano competente","El acta o documento de aprobación está firmado; sin firma no se considera válido","La formación es del último ejercicio (periodicidad anual)"]'::jsonb),
(4, 'Examen anual de experto externo', 'Art. 28 Ley 10/2010',
 'Informe de experto externo sobre las medidas de control interno.',
 '["Existe informe de un experto externo identificado","El informe está fechado dentro de los últimos 13 meses","El informe está firmado por el experto"]'::jsonb),
(5, 'Política de admisión de clientes', 'Art. 26.1 Ley 10/2010',
 'Documento de política de admisión aprobado por el órgano de administración.',
 '["Define categorías de riesgo y clientes no admisibles","Consta aprobación por el órgano de administración","El documento está firmado y fechado"]'::jsonb),
(6, 'Autoevaluación de riesgo BC/FT', 'Art. 32 RD 304/2014',
 'Informe de autoevaluación de riesgo actualizado.',
 '["Analiza clientes, productos, canales y zonas geográficas","Está fechado y actualizado","Consta revisión o aprobación por el órgano competente"]'::jsonb)
on conflict do nothing;
