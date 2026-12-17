-- ============================================================
-- Motores de venta · Fase 2: catálogo (2026-12-16)
--
-- Ranking de "más vendidos" para ordenar el catálogo. Devuelve SOLO la
-- posición de cada producto (sin cantidades, montos ni clientes), contando
-- unidades de pedidos reales de los últimos 30 días (sin pendientes ni
-- cancelados). `mas_vendido` marca al primero solo si tiene 3+ pedidos:
-- con menos, la etiqueta "Más vendido" no significaría nada.
-- ============================================================
create or replace function public.ranking_productos()
returns table (producto_id text, posicion integer, mas_vendido boolean)
language sql
stable
security definer
set search_path = public
as $$
  with t as (
    select pv.producto_id,
           sum(vi.cantidad)     as unidades,
           count(distinct v.id) as pedidos
    from venta_items vi
    join ventas v              on v.id = vi.venta_id
    join producto_variantes pv on pv.id = vi.producto_variante_id
    join productos p           on p.id = pv.producto_id and p.activo
    where v.created_at >= now() - interval '30 days'
      and v.estado not in ('pendiente', 'cancelado')
    group by pv.producto_id
  ), r as (
    select producto_id, pedidos,
           row_number() over (order by unidades desc, pedidos desc, producto_id)::int as posicion
    from t
  )
  select producto_id, posicion, (posicion = 1 and pedidos >= 3) as mas_vendido
  from r
$$;

revoke all on function public.ranking_productos() from public;
grant execute on function public.ranking_productos() to anon, authenticated;
