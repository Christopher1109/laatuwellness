ALTER TABLE public.classes ADD COLUMN IF NOT EXISTS slot_start time;
COMMENT ON COLUMN public.classes.slot_start IS 'Template row time (schedule_templates.start_time) this class belongs to when its real time was changed by hand; NULL when the class sits at its template time or has no template.';

CREATE OR REPLACE FUNCTION public.reschedule_class(_class_id uuid, _start_time text)
 RETURNS timestamptz
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_tz constant text := 'America/Monterrey';
  v_class public.classes;
  v_day date;
  v_old time;
  v_new time := _start_time::time;
  v_start timestamptz;
  v_slot time;
BEGIN
  SELECT * INTO v_class FROM public.classes WHERE id = _class_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CLASS_NOT_FOUND';
  END IF;

  IF NOT (public.has_role(auth.uid(), 'admin')
          OR (public.has_role(auth.uid(), 'staff') AND public.is_staff(auth.uid()))
          OR (public.is_recovery(auth.uid()) AND v_class.module_key = 'rehabilitacion')) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  v_day := (v_class.starts_at AT TIME ZONE v_tz)::date;
  v_old := (v_class.starts_at AT TIME ZONE v_tz)::time;
  v_start := (v_day + v_new) AT TIME ZONE v_tz;

  IF v_start = v_class.starts_at THEN
    RETURN v_class.starts_at;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.classes c
    WHERE c.id <> v_class.id
      AND c.active
      AND c.module_key IS NOT DISTINCT FROM v_class.module_key
      AND c.starts_at = v_start
  ) THEN
    RAISE EXCEPTION 'CLASS_TIME_TAKEN';
  END IF;

  v_slot := v_class.slot_start;
  IF v_slot IS NULL AND v_class.module_key IS NOT NULL THEN
    SELECT t.start_time INTO v_slot FROM public.schedule_templates t
    WHERE t.module_key = v_class.module_key
      AND t.month = date_trunc('month', v_day)::date
      AND t.active = true
      AND t.weekday = EXTRACT(ISODOW FROM v_day)::int - 1
      AND (coalesce(t.actual_start, t.start_time) = v_old OR t.start_time = v_old)
    ORDER BY (coalesce(t.actual_start, t.start_time) = v_old) DESC
    LIMIT 1;
  END IF;

  UPDATE public.classes
  SET starts_at = v_start, slot_start = v_slot, manual_override = true
  WHERE id = v_class.id;

  RETURN v_start;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.reschedule_class(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reschedule_class(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.publish_schedule_range(_module_key text, _from date, _to date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_tz constant text := 'America/Monterrey';
  v_day date;
  v_t record;
  v_touched integer := 0;
  v_class public.classes;
  v_waiting integer;
  v_reserved integer;
  v_coach uuid;
  v_coach_name text;
  v_time time;
  v_start timestamptz;
  v_label text;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR (public.has_role(auth.uid(), 'staff') AND public.is_staff(auth.uid())) OR (public.is_recovery(auth.uid()) AND _module_key = 'rehabilitacion')) THEN
    RAISE EXCEPTION 'Solo administración puede actualizar la programación';
  END IF;

  FOR v_day IN SELECT generate_series(_from, _to, interval '1 day')::date LOOP
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM public.schedule_blackouts b
      WHERE b.module_key = _module_key AND b.day = v_day
    );

    FOR v_t IN
      SELECT * FROM public.schedule_templates
      WHERE module_key = _module_key
        AND month = date_trunc('month', v_day)::date
        AND active = true
        AND weekday = EXTRACT(ISODOW FROM v_day)::int - 1
    LOOP
      CONTINUE WHEN EXISTS (
        SELECT 1 FROM public.schedule_slot_blocks sb
        WHERE sb.module_key = _module_key AND sb.day = v_day
          AND sb.start_time = v_t.start_time
      );

      v_time := coalesce(v_t.actual_start, v_t.start_time);
      v_start := (v_day + v_time) AT TIME ZONE v_tz;

      v_coach := CASE WHEN v_t.is_tbd THEN NULL ELSE v_t.coach_id END;
      IF v_t.is_rotation THEN
        SELECT g.coach_id INTO v_coach FROM public.get_weekend_coach(v_day) g LIMIT 1;
      END IF;
      v_coach_name := NULL;
      IF v_coach IS NOT NULL THEN
        SELECT full_name INTO v_coach_name FROM public.staff_profiles WHERE id = v_coach;
      END IF;
      v_label := coalesce(v_coach_name, CASE WHEN v_t.is_rotation THEN 'Rotación' ELSE 'Coach por anunciar' END);

      -- A class whose time was changed by hand (slot_start) still belongs to its template row.
      SELECT * INTO v_class FROM public.classes c
      WHERE c.module_key = _module_key
        AND (c.starts_at AT TIME ZONE v_tz)::date = v_day
        AND (
          c.slot_start = v_t.start_time
          OR (c.slot_start IS NULL AND (c.starts_at AT TIME ZONE v_tz)::time IN (v_time, v_t.start_time))
        )
      ORDER BY (c.slot_start IS NOT NULL) DESC, (c.starts_at = v_start) DESC, c.active DESC, c.created_at, c.id
      LIMIT 1;

      IF NOT FOUND THEN
        INSERT INTO public.classes (module_key, class_type_id, room, instructor, starts_at, duration_min, capacity, tokens_cost, active, coach_id, is_tbd)
        VALUES (_module_key, v_t.class_type_id, v_t.room, v_label, v_start, v_t.duration_min, v_t.capacity, 1, true, v_coach, v_coach IS NULL);
      ELSE
        SELECT count(*) FILTER (WHERE status = 'reservada'), count(*) FILTER (WHERE status IN ('reservada', 'lista_espera'))
          INTO v_reserved, v_waiting
          FROM public.bookings WHERE class_id = v_class.id;
        IF v_class.manual_override THEN
          UPDATE public.classes
          SET active = true,
              starts_at = CASE WHEN v_waiting = 0 AND slot_start IS NULL THEN v_start ELSE starts_at END
          WHERE id = v_class.id;
        ELSE
          UPDATE public.classes
          SET coach_id = v_coach,
              instructor = v_label,
              is_tbd = v_coach IS NULL,
              class_type_id = v_t.class_type_id,
              room = v_t.room,
              duration_min = v_t.duration_min,
              capacity = GREATEST(v_t.capacity, v_reserved),
              starts_at = CASE WHEN v_waiting = 0 AND slot_start IS NULL THEN v_start ELSE starts_at END,
              active = true
          WHERE id = v_class.id;
        END IF;
      END IF;
      v_touched := v_touched + 1;
    END LOOP;
  END LOOP;

  UPDATE public.classes c
  SET active = false
  WHERE c.module_key = _module_key
    AND c.active
    AND NOT c.manual_override
    AND (c.starts_at AT TIME ZONE v_tz)::date BETWEEN _from AND _to
    AND NOT EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.class_id = c.id AND b.status IN ('reservada', 'lista_espera')
    )
    AND (
      EXISTS (
        SELECT 1 FROM public.schedule_blackouts b
        WHERE b.module_key = _module_key AND b.day = (c.starts_at AT TIME ZONE v_tz)::date
      )
      OR NOT EXISTS (
        SELECT 1 FROM public.schedule_templates t
        WHERE t.module_key = _module_key
          AND t.active = true
          AND t.month = date_trunc('month', (c.starts_at AT TIME ZONE v_tz)::date)::date
          AND t.weekday = EXTRACT(ISODOW FROM (c.starts_at AT TIME ZONE v_tz)::date)::int - 1
          AND coalesce(t.actual_start, t.start_time) = (c.starts_at AT TIME ZONE v_tz)::time
          AND NOT EXISTS (
            SELECT 1 FROM public.schedule_slot_blocks sb
            WHERE sb.module_key = _module_key
              AND sb.day = (c.starts_at AT TIME ZONE v_tz)::date
              AND sb.start_time = t.start_time
          )
      )
      OR EXISTS (
        SELECT 1 FROM public.classes c2
        WHERE c2.module_key = c.module_key
          AND c2.starts_at = c.starts_at
          AND c2.active
          AND c2.id <> c.id
          AND (c2.created_at < c.created_at OR (c2.created_at = c.created_at AND c2.id < c.id))
      )
    );

  RETURN v_touched;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_schedule_slot_block(_module_key text, _day date, _start_time text, _blocked boolean)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _time time := _start_time::time;
  _real time;
  _class_id uuid;
  _slot time;
  _b record;
  _cancelled int := 0;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin')
          OR (public.has_role(auth.uid(), 'staff') AND public.is_staff(auth.uid()))
          OR (public.is_recovery(auth.uid()) AND _module_key = 'rehabilitacion')) THEN
    RAISE EXCEPTION 'Solo administración puede bloquear horarios';
  END IF;

  -- Called with the real time of a class whose time was changed by hand:
  -- block the template row it belongs to.
  SELECT id, slot_start INTO _class_id, _slot FROM public.classes
  WHERE module_key = _module_key
    AND slot_start IS NOT NULL
    AND (starts_at AT TIME ZONE 'America/Monterrey')::date = _day
    AND (starts_at AT TIME ZONE 'America/Monterrey')::time = _time
  ORDER BY active DESC, created_at
  LIMIT 1;
  IF _slot IS NOT NULL THEN
    _time := _slot;
  END IF;

  SELECT t.actual_start INTO _real FROM public.schedule_templates t
  WHERE t.module_key = _module_key
    AND t.month = date_trunc('month', _day)::date
    AND t.weekday = EXTRACT(ISODOW FROM _day)::int - 1
    AND t.start_time = _time
  LIMIT 1;
  _real := coalesce(_real, _time);

  IF _class_id IS NULL THEN
    SELECT id INTO _class_id FROM public.classes
    WHERE module_key = _module_key
      AND (starts_at AT TIME ZONE 'America/Monterrey')::date = _day
      AND (
        slot_start = _time
        OR (slot_start IS NULL AND (starts_at AT TIME ZONE 'America/Monterrey')::time IN (_real, _time))
      )
    ORDER BY active DESC, created_at
    LIMIT 1;
  END IF;

  IF _blocked THEN
    INSERT INTO public.schedule_slot_blocks (module_key, day, start_time, created_by)
      VALUES (_module_key, _day, _time, auth.uid())
      ON CONFLICT (module_key, day, start_time) DO NOTHING;

    IF _class_id IS NOT NULL THEN
      FOR _b IN
        SELECT id, user_id, tokens_spent, credit_kind FROM public.bookings
        WHERE class_id = _class_id AND status IN ('reservada', 'lista_espera')
      LOOP
        UPDATE public.bookings SET status = 'cancelada' WHERE id = _b.id;
        IF _b.tokens_spent > 0 THEN
          INSERT INTO public.token_ledger (user_id, delta, reason, created_by, credit_kind)
            VALUES (_b.user_id, _b.tokens_spent, 'Clase cancelada por el estudio', auth.uid(), _b.credit_kind);
        END IF;
        _cancelled := _cancelled + 1;
      END LOOP;
      UPDATE public.classes SET active = false WHERE id = _class_id;
    END IF;
  ELSE
    DELETE FROM public.schedule_slot_blocks
      WHERE module_key = _module_key AND day = _day AND start_time = _time;
    IF _class_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.schedule_blackouts WHERE module_key = _module_key AND day = _day
    ) THEN
      UPDATE public.classes SET active = true WHERE id = _class_id;
    END IF;
  END IF;

  RETURN _cancelled;
END;
$function$;