-- YA APLICADO directamente en la base de Lovable Cloud el 2026-12-01. Archivo solo de referencia:
-- no moverlo a drizzle/migrations ni supabase/migrations (Lovable lo volvería a correr).

-- Vigencia de membresías editable desde la ficha del cliente (panel admin).
--
-- client_membership_periods(_user_id): periodos con fechas de acceso
--   (membresías por día: Founders, The Everyday, Two a Day…) que siguen
--   vigentes, están por iniciar o vencieron hace menos de 60 días.
-- admin_set_membership_period(_transaction_id, _starts_on, _ends_on):
--   cambia inicio y fin (fechas locales de Monterrey; el fin es a las 23:59:59).
--   Si el periodo cambia de fin y la clienta tiene periodos posteriores
--   (p. ej. una renovación ya pagada), éstos se recorren los mismos días para
--   que no se encimen ni quede un hueco. Queda registrado en el historial.
-- Solo admin / staff. CREATE OR REPLACE: se puede correr más de una vez.

CREATE OR REPLACE FUNCTION public.client_membership_periods(_user_id uuid)
 RETURNS TABLE(transaction_id uuid, plan_name text, starts_at timestamptz, ends_at timestamptz,
               payment_method text, amount_cents integer, created_at timestamptz)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not (public.has_role(auth.uid(), 'admin') or public.is_staff(auth.uid())) then
    raise exception 'FORBIDDEN';
  end if;
  return query
  select t.id, p.name, t.access_starts_at, t.access_ends_at, t.payment_method, t.amount_cents, t.created_at
    from public.transactions t
    join public.token_plans p on p.id = t.plan_id
   where t.user_id = _user_id
     and t.status = 'completed'
     and p.daily_class_limit is not null
     and t.access_starts_at is not null
     and t.access_ends_at is not null
     and t.access_ends_at > now() - interval '60 days'
   order by t.access_starts_at, t.access_ends_at;
end; $function$;

GRANT EXECUTE ON FUNCTION public.client_membership_periods(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_membership_period(_transaction_id uuid, _starts_on date, _ends_on date)
 RETURNS timestamptz
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  _tx record;
  _new_start timestamptz;
  _new_end timestamptz;
  _shift interval;
  _moved int := 0;
begin
  if not (public.has_role(auth.uid(), 'admin') or public.is_staff(auth.uid())) then
    raise exception 'FORBIDDEN';
  end if;
  if _starts_on is null or _ends_on is null then raise exception 'INVALID_DATES'; end if;
  if _ends_on < _starts_on then raise exception 'END_BEFORE_START'; end if;

  select t.id, t.user_id, t.access_starts_at, t.access_ends_at, p.name as plan_name
    into _tx
    from public.transactions t join public.token_plans p on p.id = t.plan_id
   where t.id = _transaction_id and t.status = 'completed'
     and p.daily_class_limit is not null and t.access_ends_at is not null
   for update of t;
  if not found then raise exception 'MEMBERSHIP_NOT_FOUND'; end if;

  _new_start := (_starts_on::timestamp) at time zone 'America/Monterrey';
  _new_end := ((_ends_on::timestamp) + interval '23 hours 59 minutes 59 seconds') at time zone 'America/Monterrey';
  _shift := _new_end - _tx.access_ends_at;

  -- Periodos posteriores (renovaciones ya pagadas) se recorren lo mismo.
  if _shift <> interval '0' then
    update public.transactions t2
       set access_starts_at = t2.access_starts_at + _shift,
           access_ends_at = t2.access_ends_at + _shift
      from public.token_plans p2
     where p2.id = t2.plan_id
       and t2.user_id = _tx.user_id
       and t2.id <> _tx.id
       and t2.status = 'completed'
       and p2.daily_class_limit is not null
       and t2.access_starts_at is not null
       and t2.access_starts_at >= _tx.access_ends_at;
    get diagnostics _moved = row_count;
  end if;

  update public.transactions
     set access_starts_at = _new_start, access_ends_at = _new_end
   where id = _tx.id;

  perform public.log_activity('compras', 'ajuste_vigencia',
    coalesce(public.person_label(_tx.user_id), 'Usuario') || ' · vigencia de ' || _tx.plan_name ||
      ' ajustada: ' || to_char(_tx.access_starts_at at time zone 'America/Monterrey', 'DD/MM/YYYY') || '–' ||
      to_char(_tx.access_ends_at at time zone 'America/Monterrey', 'DD/MM/YYYY') || ' → ' ||
      to_char(_starts_on, 'DD/MM/YYYY') || '–' || to_char(_ends_on, 'DD/MM/YYYY') ||
      case when _moved > 0 then ' (se recorrieron ' || _moved || ' periodo(s) siguiente(s))' else '' end,
    _tx.user_id, 'transaction', _tx.id, null,
    jsonb_build_object('old_start', _tx.access_starts_at, 'old_end', _tx.access_ends_at,
                       'new_start', _new_start, 'new_end', _new_end, 'moved_next', _moved));

  return _new_end;
end; $function$;

GRANT EXECUTE ON FUNCTION public.admin_set_membership_period(uuid, date, date) TO authenticated;
