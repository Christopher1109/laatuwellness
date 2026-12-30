-- La coach puede cambiar el tipo de clase (p. ej. de Classic Pilates a Jump
-- Pilates) de sus propias clases, aunque ya tengan reservadas.
--   * solo clases activas que no han empezado
--   * solo tipos activos del mismo salón y que se pagan con el mismo crédito,
--     para que las reservas existentes sigan siendo válidas
--   * no mueve cupo, horario, coach ni reservas
--   * marca manual_override para que republicar la programación no lo regrese
CREATE OR REPLACE FUNCTION public.set_class_type(_class_id uuid, _class_type_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_class public.classes;
  v_type public.class_types;
  v_current_kind text;
BEGIN
  SELECT * INTO v_class FROM public.classes WHERE id = _class_id FOR UPDATE;
  -- can_view_coach: administración, recepción o la propia coach de la clase.
  IF NOT FOUND OR NOT coalesce(public.can_view_coach(v_class.coach_id), false) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF NOT v_class.active OR v_class.starts_at <= now() THEN
    RAISE EXCEPTION 'CLASS_PAST';
  END IF;

  SELECT * INTO v_type FROM public.class_types
  WHERE id = _class_type_id AND active AND module_key = v_class.module_key;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'TYPE_NOT_AVAILABLE';
  END IF;

  IF v_class.class_type_id = v_type.id THEN
    RETURN v_type.id;
  END IF;

  SELECT credit_kind INTO v_current_kind FROM public.class_types WHERE id = v_class.class_type_id;
  IF v_type.credit_kind IS DISTINCT FROM v_current_kind THEN
    RAISE EXCEPTION 'TYPE_NOT_AVAILABLE';
  END IF;

  UPDATE public.classes
  SET class_type_id = v_type.id, manual_override = true
  WHERE id = v_class.id;

  RETURN v_type.id;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.set_class_type(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_class_type(uuid, uuid) TO authenticated, service_role;
