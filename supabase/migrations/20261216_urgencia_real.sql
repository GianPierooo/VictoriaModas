-- ============================================================
-- Motores de venta · Fase 1: urgencia REAL en la ficha de producto
-- (2026-12-16)
--
-- Regla de oro: todo número que ve la clienta sale de datos reales; si el
-- dato no existe o es muy bajo, el elemento no se muestra. Nada inventado
-- (Código de Protección al Consumidor, Ley 29571 / INDECOPI).
-- ============================================================

-- 1) "N clientas lo compraron esta semana"
--    venta_items/ventas NO son legibles por el público (RLS), y así debe
--    seguir. Esta función devuelve SOLO un agregado por producto, sin
--    montos, clientes ni fechas, y SOLO cuando hay al menos 3 pedidos
--    distintos en los últimos 7 días (con menos, el número no aporta y
--    podría identificar a alguien). Excluye pedidos pendientes y cancelados.
create or replace function public.ventas_semana_productos()
returns table (producto_id text, pedidos integer, unidades integer)
language sql
stable
security definer
set search_path = public
as $$
  select pv.producto_id,
         count(distinct v.id)::int as pedidos,
         sum(vi.cantidad)::int     as unidades
  from venta_items vi
  join ventas v              on v.id = vi.venta_id
  join producto_variantes pv on pv.id = vi.producto_variante_id
  where v.created_at >= now() - interval '7 days'
    and v.estado not in ('pendiente', 'cancelado')
  group by pv.producto_id
  having count(distinct v.id) >= 3
$$;

revoke all on function public.ventas_semana_productos() from public;
grant execute on function public.ventas_semana_productos() to anon, authenticated;

-- 2) Etiquetas con descuento sin oferta real detrás.
--    El campo `badge` es texto libre y 4 productos tenían "-20%", "-24%",
--    "-28%" sin precio anterior: un descuento que no existe. Desde ahora el
--    porcentaje SOLO lo calcula el servidor desde precio_anterior_pen
--    (api/stock.js#ofertaFor). Se limpian los existentes y un CHECK impide
--    volver a guardar números o "oferta" en la etiqueta.
--    Valores previos (por si hay que consultarlos): blusa-seda-francesa "-28%",
--    pantalon-scuba-vena "-20%", vestido-lame-elegante "-20%",
--    vestido-rit-elegante "-24%".
update public.productos
   set badge = null
 where badge ~ '[0-9]' or badge ~* 'oferta|descuento|rebaja|%';

alter table public.productos
  drop constraint if exists productos_badge_sin_descuento;
alter table public.productos
  add constraint productos_badge_sin_descuento
  check (badge is null or (badge !~ '[0-9%]' and badge !~* 'oferta|descuento|rebaja'));
