-- Precio de mayoreo privado (2026-12-17).
-- Antes: cualquiera con la llave pública podía leer producto_variantes.precio_mayor_pen.
-- Ahora: anon y authenticated leen todas las columnas MENOS esa. El panel la lee y
-- la guarda con dos RPC que exigen es_staff(). Postgres pide SELECT sobre la columna
-- para hacer upsert con ella, por eso el formulario la guarda aparte.

revoke select on public.producto_variantes from anon, authenticated;
grant select (id, producto_id, talla_id, color_id, stock, precio_menor_pen, precio_menor_usd,
              canal, activo, precio_anterior_pen, oferta_hasta, codigo)
  on public.producto_variantes to anon, authenticated;

create or replace function public.admin_precios_mayor(p_producto_id text)
returns table (id uuid, precio_mayor_pen numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_staff() then raise exception 'no autorizado' using errcode = '42501'; end if;
  return query select v.id, v.precio_mayor_pen::numeric from producto_variantes v where v.producto_id = p_producto_id;
end $$;

-- p_precios: [{"id": "<uuid>", "precio": 25.5 | null}, ...]
create or replace function public.admin_guardar_precios_mayor(p_precios jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_staff() then raise exception 'no autorizado' using errcode = '42501'; end if;
  update producto_variantes v
     set precio_mayor_pen = nullif(e->>'precio', '')::numeric
    from jsonb_array_elements(coalesce(p_precios, '[]'::jsonb)) e
   where v.id = (e->>'id')::uuid;
end $$;

revoke all on function public.admin_precios_mayor(text) from public, anon;
revoke all on function public.admin_guardar_precios_mayor(jsonb) from public, anon;
grant execute on function public.admin_precios_mayor(text) to authenticated;
grant execute on function public.admin_guardar_precios_mayor(jsonb) to authenticated;
