-- Las clientas con cobro automático activo pueden reservar con su membresía
-- los días que siguen al vencimiento, aunque el cargo se haga hasta el último
-- día del periodo. Las clientas sin cobro automático siguen igual.
--   * mismas condiciones que due_renewals (tarjeta, plan renovable, sin baja)
--   * si la renovación de ese ciclo ya falló (cargo pendiente), no aplica
--   * tope de 8 días después del vencimiento (la ventana de reservas)
CREATE OR REPLACE FUNCTION public.user_daily_class_limit(_user_id uuid, _at timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT coalesce(
    (SELECT max(p.daily_class_limit)::int
       FROM public.transactions t JOIN public.token_plans p ON p.id = t.plan_id
      WHERE t.user_id = _user_id AND t.status = 'completed' AND p.daily_class_limit IS NOT NULL
        AND _at BETWEEN t.access_starts_at AND t.access_ends_at),
    (SELECT max(r.daily_class_limit)::int
       FROM public.membership_cycles(_user_id) c
       JOIN public.auto_renewals ar ON ar.user_id = c.user_id AND ar.family_id = c.family_id
       JOIN public.token_plans r ON r.id = ar.plan_id AND r.active AND r.card_renewable
       JOIN public.saved_cards sc ON sc.user_id = c.user_id AND sc.auto_renew
      WHERE c.is_daily AND NOT c.stripe_subscription
        AND c.ends_at > now()
        AND _at > c.ends_at AND _at <= c.ends_at + interval '8 days'
        AND NOT EXISTS (
          SELECT 1 FROM public.renewal_opt_outs o
           WHERE o.user_id = c.user_id AND o.cycle_end = c.ends_at
             AND (o.family_id = c.family_id OR o.family_id IS NULL))
        AND NOT EXISTS (
          SELECT 1 FROM public.membership_fees f
           WHERE f.user_id = c.user_id AND f.kind = 'renovacion'
             AND f.cycle_end = c.ends_at AND f.status = 'pending_charge'))
  )
$function$;
