-- ============================================================
-- Reseñas verificadas (motores de venta · fase 4)
-- ------------------------------------------------------------
-- Regla: SOLO opina quien compró. Cada venta tiene un enlace privado
-- (`ventas.token_resena`) que la tienda manda por WhatsApp o que la clienta
-- ve en "Mis pedidos". Con ese enlace puede reseñar las prendas de ESE
-- pedido, una vez cada una, cuando el pedido ya fue despachado o entregado.
-- Toda reseña entra como "pendiente" y la publica el staff desde
-- /admin/resenas. Nada de reseñas inventadas: no hay insert directo, solo la
-- RPC crear_resena(), que valida todo en el servidor.
-- ============================================================

alter table public.ventas add column if not exists token_resena uuid not null default gen_random_uuid();
create unique index if not exists ventas_token_resena_key on public.ventas (token_resena);

create table if not exists public.resenas (
  id uuid primary key default gen_random_uuid(),
  producto_id text not null references public.productos (id) on delete cascade,
  venta_id uuid not null references public.ventas (id) on delete cascade,
  calificacion smallint not null check (calificacion between 1 and 5),
  titulo text check (titulo is null or char_length(titulo) <= 80),
  texto text not null check (char_length(texto) between 10 and 1000),
  ajuste text check (ajuste in ('pequena', 'perfecta', 'grande')),
  talla text check (talla is null or char_length(talla) <= 10),
  fotos text[] not null default '{}' check (coalesce(array_length(fotos, 1), 0) <= 3),
  nombre_publico text not null check (char_length(nombre_publico) between 2 and 40),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  respuesta text check (respuesta is null or char_length(respuesta) <= 600),
  created_at timestamptz not null default now(),
  revisado_at timestamptz,
  unique (venta_id, producto_id)
);
create index if not exists resenas_producto_estado on public.resenas (producto_id, estado);

alter table public.resenas enable row level security;

-- Público: solo aprobadas y solo columnas sin datos del pedido.
revoke all on public.resenas from anon, authenticated;
grant select (id, producto_id, calificacion, titulo, texto, ajuste, talla, fotos, nombre_publico, respuesta, created_at, estado)
  on public.resenas to anon, authenticated;
grant update (estado, respuesta, revisado_at, fotos), delete on public.resenas to authenticated; -- filtrado por políticas (staff)

drop policy if exists resenas_select_publico on public.resenas;
create policy resenas_select_publico on public.resenas for select using (estado = 'aprobada' or public.es_staff());
drop policy if exists resenas_update_staff on public.resenas;
create policy resenas_update_staff on public.resenas for update to authenticated using (public.es_staff()) with check (public.es_staff());
drop policy if exists resenas_delete_staff on public.resenas;
create policy resenas_delete_staff on public.resenas for delete to authenticated using (public.es_admin());

-- ¿El token es de una venta que ya puede reseñarse? (despachada/entregada,
-- dentro de 180 días). Usado por las RPC y por la política de fotos.
create or replace function public.token_resena_valido(p_token text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from ventas v
    where v.token_resena::text = p_token
      and v.estado in ('enviado', 'entregado')
      and v.created_at > now() - interval '180 days'
  )
$$;
revoke all on function public.token_resena_valido(text) from public;
grant execute on function public.token_resena_valido(text) to anon, authenticated;

-- Datos mínimos para la página /resena/:token (sin teléfono, sin montos).
create or replace function public.resena_pedido(p_token uuid)
returns json
language plpgsql stable security definer set search_path = public
as $$
declare
  v ventas%rowtype;
  v_nombre text;
begin
  select * into v from ventas where token_resena = p_token;
  if not found then
    return json_build_object('ok', false, 'motivo', 'no_existe');
  end if;
  if v.estado not in ('enviado', 'entregado') then
    return json_build_object('ok', false, 'motivo', 'aun_no', 'codigo', v.codigo);
  end if;
  if v.created_at <= now() - interval '180 days' then
    return json_build_object('ok', false, 'motivo', 'vencido', 'codigo', v.codigo);
  end if;
  select split_part(coalesce(c.nombre, ''), ' ', 1) into v_nombre from clientes c where c.id = v.cliente_id;
  return json_build_object(
    'ok', true,
    'codigo', v.codigo,
    'nombre', nullif(v_nombre, ''),
    'productos', coalesce((
      select json_agg(x order by x->>'nombre')
      from (
        select distinct on (p.id) json_build_object(
          'producto_id', p.id,
          'nombre', p.nombre,
          'talla', t.nombre,
          'color', co.nombre,
          'imagen', (select pi.url from producto_imagenes pi where pi.producto_id = p.id order by pi.orden nulls last limit 1),
          'ya_resenado', exists (select 1 from resenas r where r.venta_id = v.id and r.producto_id = p.id)
        ) as x
        from venta_items vi
        join producto_variantes pv on pv.id = vi.producto_variante_id
        join productos p on p.id = pv.producto_id
        left join tallas t on t.id = pv.talla_id
        left join colores co on co.id = pv.color_id
        where vi.venta_id = v.id
        order by p.id
      ) s
    ), '[]'::json)
  );
end
$$;
revoke all on function public.resena_pedido(uuid) from public;
grant execute on function public.resena_pedido(uuid) to anon, authenticated;

create or replace function public.crear_resena(
  p_token uuid,
  p_producto_id text,
  p_calificacion int,
  p_texto text,
  p_nombre_publico text,
  p_titulo text default null,
  p_ajuste text default null,
  p_talla text default null,
  p_fotos text[] default '{}'
)
returns uuid
language plpgsql volatile security definer set search_path = public
as $$
declare
  v ventas%rowtype;
  v_id uuid;
  f text;
begin
  select * into v from ventas where token_resena = p_token;
  if not found or not public.token_resena_valido(p_token::text) then
    raise exception 'Este enlace de reseña no es válido o todavía no está disponible.';
  end if;
  if not exists (
    select 1 from venta_items vi join producto_variantes pv on pv.id = vi.producto_variante_id
    where vi.venta_id = v.id and pv.producto_id = p_producto_id
  ) then
    raise exception 'Esa prenda no es parte de este pedido.';
  end if;
  if exists (select 1 from resenas where venta_id = v.id and producto_id = p_producto_id) then
    raise exception 'Ya dejaste tu reseña de esta prenda. ¡Gracias!';
  end if;
  -- Las fotos solo pueden venir de la carpeta de este pedido.
  foreach f in array coalesce(p_fotos, '{}') loop
    if f !~ ('^pendientes/' || p_token::text || '/[A-Za-z0-9._-]+$') then
      raise exception 'Foto no válida.';
    end if;
  end loop;

  insert into resenas (producto_id, venta_id, calificacion, titulo, texto, ajuste, talla, fotos, nombre_publico)
  values (
    p_producto_id, v.id, p_calificacion,
    nullif(btrim(p_titulo), ''), btrim(p_texto),
    nullif(p_ajuste, ''), nullif(btrim(p_talla), ''),
    coalesce(p_fotos, '{}'), btrim(p_nombre_publico)
  )
  returning id into v_id;
  return v_id;
end
$$;
revoke all on function public.crear_resena(uuid, text, int, text, text, text, text, text, text[]) from public;
grant execute on function public.crear_resena(uuid, text, int, text, text, text, text, text, text[]) to anon, authenticated;

-- Promedio y cantidad por producto (solo aprobadas) para las tarjetas.
create or replace function public.resumen_resenas()
returns table (producto_id text, cantidad int, promedio numeric)
language sql stable security definer set search_path = public
as $$
  select producto_id, count(*)::int, round(avg(calificacion)::numeric, 1)
  from resenas where estado = 'aprobada'
  group by producto_id
$$;
revoke all on function public.resumen_resenas() from public;
grant execute on function public.resumen_resenas() to anon, authenticated;

-- Fotos: bucket propio, público para leer, máx. 3 MB, solo imágenes. Subir
-- solo a pendientes/<token válido>/; borrar solo staff.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resenas-fotos', 'resenas-fotos', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists resenas_fotos_select on storage.objects;
create policy resenas_fotos_select on storage.objects for select using (bucket_id = 'resenas-fotos');
drop policy if exists resenas_fotos_insert on storage.objects;
create policy resenas_fotos_insert on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'resenas-fotos'
    and (storage.foldername(name))[1] = 'pendientes'
    and public.token_resena_valido((storage.foldername(name))[2])
  );
drop policy if exists resenas_fotos_delete_staff on storage.objects;
create policy resenas_fotos_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'resenas-fotos' and public.es_staff());

-- Panel: lista completa con el código del pedido (solo staff).
create or replace function public.admin_listar_resenas()
returns table (
  id uuid, producto_id text, producto_nombre text, venta_codigo text, calificacion smallint, titulo text, texto text,
  ajuste text, talla text, fotos text[], nombre_publico text, estado text, respuesta text, created_at timestamptz, revisado_at timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.es_staff() then
    raise exception 'Solo el equipo puede ver las reseñas.';
  end if;
  return query
    select r.id, r.producto_id, p.nombre, v.codigo, r.calificacion, r.titulo, r.texto, r.ajuste, r.talla, r.fotos,
           r.nombre_publico, r.estado, r.respuesta, r.created_at, r.revisado_at
    from resenas r join productos p on p.id = r.producto_id join ventas v on v.id = r.venta_id
    order by (r.estado = 'pendiente') desc, r.created_at desc;
end
$$;
revoke all on function public.admin_listar_resenas() from public;
grant execute on function public.admin_listar_resenas() to authenticated;
