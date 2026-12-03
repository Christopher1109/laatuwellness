import { useEffect, useMemo, useState } from "react";
import { classTitle } from "@/lib/class-focus";
import { CREDIT_ERRORS } from "@/lib/credit-kinds";
import { describeError } from "@/lib/describe-error";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  startOfDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { es } from "date-fns/locale";
import { HOURS, MINUTES, monterreyTime, timeLabel12 } from "@/lib/class-time";
import { ChevronLeft, ChevronRight, MapPin, Users, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import type { Tables } from "@/integrations/supabase/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { tryChargePendingNoShowFee } from "@/utils/membership-fee";
import { coachSwatch, normalizeHex } from "@/lib/coach-colors";
import { AddClassForm } from "@/components/admin/add-class-form";

type ClassRow = Tables<"classes">;
type BookingRow = Tables<"bookings">;

type ViewMode = "day" | "week" | "month";

const MODULE_LABELS: Record<string, string> = {
  reformer: "Reformer",
  "4mat": "4mat",
  contraste: "Contraste",
  nutricion: "Nutrición",
  psicologia: "Psicología",
  rehabilitacion: "DorisFisio",
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function rangeForView(date: Date | null, view: ViewMode) {
  const anchor = date ?? new Date();
  if (view === "day") {
    const d = startOfDay(anchor);
    return { start: d, end: addDays(d, 1) };
  }
  if (view === "week") {
    return {
      start: startOfWeek(anchor, { weekStartsOn: 0 }),
      end: addDays(endOfWeek(anchor, { weekStartsOn: 0 }), 1),
    };
  }
  return { start: startOfMonth(anchor), end: addDays(endOfMonth(anchor), 1) };
}

/** Color de la etiqueta de cada salón, para distinguirlos de un vistazo. */
const MODULE_TAG: Record<string, string> = {
  reformer: "border-sky-300 bg-sky-50 text-sky-900",
  "4mat": "border-violet-300 bg-violet-50 text-violet-900",
  contraste: "border-orange-300 bg-orange-50 text-orange-900",
  rehabilitacion: "border-emerald-300 bg-emerald-50 text-emerald-900",
};

export function AdminSchedulePanel({
  modules,
  title,
  initialModule = null,
}: {
  modules: string[];
  title: string;
  /** Salón preseleccionado en el filtro (null = todos juntos). */
  initialModule?: string | null;
}) {
  const qc = useQueryClient();
  const multi = modules.length > 1;
  const [salon, setSalon] = useState<string | null>(
    initialModule && modules.includes(initialModule) ? initialModule : null,
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [view, setView] = useState<ViewMode>("day");
  const [monthCursor, setMonthCursor] = useState<Date | null>(null);
  const [openClassId, setOpenClassId] = useState<string | null>(null);
  // Al montar en cliente se fijan las fechas locales para evitar desfases de
  // hidratación y para que la vista arranque siempre con el día de hoy completo.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const today = new Date();
    setSelectedDate(startOfDay(today));
    setMonthCursor(startOfMonth(today));
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const { start, end } = useMemo(() => rangeForView(selectedDate, view), [selectedDate, view]);

  const { data: classes } = useQuery({
    enabled: selectedDate != null,
    queryKey: ["admin-schedule-classes", modules.join(","), start.toISOString(), end.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select("*")
        .in("module_key", modules)
        .eq("active", true)
        .gte("starts_at", start.toISOString())
        .lt("starts_at", end.toISOString())
        .order("starts_at");
      if (error) throw error;
      return data as ClassRow[];
    },
  });

  const classIds = useMemo(() => (classes ?? []).map((c) => c.id), [classes]);

  const { data: bookingCounts } = useQuery({
    enabled: classIds.length > 0,
    queryKey: ["admin-schedule-counts", classIds.join(",")],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("class_id, status")
        .in("class_id", classIds);
      if (error) throw error;
      const map = new Map<string, { reservada: number; lista_espera: number }>();
      for (const b of data ?? []) {
        const acc = map.get(b.class_id) ?? { reservada: 0, lista_espera: 0 };
        if (b.status === "reservada") acc.reservada += 1;
        if (b.status === "lista_espera") acc.lista_espera += 1;
        map.set(b.class_id, acc);
      }
      return map;
    },
  });

  const { data: coaches } = useQuery({
    queryKey: ["admin-schedule-coaches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coaches").select("name, image_url");
      if (error) throw error;
      return data;
    },
  });

  // Coaches "de verdad" (staff_profiles, role coach) para ligar coach_id a
  // la clase — distinto de la tabla "coaches" (bios/fotos públicas).
  const { data: allStaffCoaches } = useQuery({
    queryKey: ["admin-schedule-staff-coaches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff_profiles")
        .select("id, full_name, color, role")
        .in("role", ["coach", "recovery"])
        .eq("active", true)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });
  // En el consultorio de DorisFisio el responsable es recovery; en los salones, coaches.
  const staffCoaches = useMemo(
    () =>
      (allStaffCoaches ?? []).filter((c) =>
        modules.includes("rehabilitacion") ? true : c.role !== "recovery",
      ),
    [allStaffCoaches, modules],
  );

  const { data: classTypes } = useQuery({
    queryKey: ["class-types", modules.join(",")],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("class_types")
        .select("id, name, module_key, default_capacity")
        .in("module_key", modules)
        .eq("active", true)
        .order("sort_order")
        .order("name");
      if (error) throw error;
      return data;
    },
  });
  const typeName = (id: string | null) =>
    id ? (classTypes ?? []).find((t) => t.id === id)?.name : undefined;
  const coachColor = (id: string | null) =>
    normalizeHex((staffCoaches ?? []).find((c) => c.id === id)?.color);

  const coachAvatar = (instructor: string) =>
    coaches?.find((c) => c.name.trim().toLowerCase() === instructor.trim().toLowerCase())
      ?.image_url ?? null;

  const byDay = useMemo(() => {
    const groups = new Map<string, ClassRow[]>();
    const visibles = salon ? (classes ?? []).filter((c) => c.module_key === salon) : classes;
    for (const c of visibles ?? []) {
      const key = format(new Date(c.starts_at), "yyyy-MM-dd");
      groups.set(key, [...(groups.get(key) ?? []), c]);
    }
    // Las clases que ya terminaron se mandan al final del día y se atenúan,
    // para que la primera tarjeta sea siempre la que sigue o la que está en curso.
    for (const [k, items] of groups) {
      const done = (c: ClassRow) =>
        new Date(c.starts_at).getTime() + c.duration_min * 60000 <= now ? 1 : 0;
      groups.set(
        k,
        [...items].sort(
          (a, b) =>
            done(a) - done(b) || new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
        ),
      );
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [classes, now, salon]);

  const monthGrid = useMemo(() => {
    if (!monthCursor) return [];
    const gridStart = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const gridEnd = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const days: Date[] = [];
    let cur = gridStart;
    while (cur <= gridEnd) {
      days.push(cur);
      cur = addDays(cur, 1);
    }
    return days;
  }, [monthCursor]);

  if (!selectedDate || !monthCursor) {
    return <div className="py-12 text-center text-muted-foreground">Cargando calendario…</div>;
  }

  return (
    <div>
      <AddClassForm
        modules={modules}
        title={title}
        coaches={(staffCoaches ?? []).map((c) => ({ id: c.id, full_name: c.full_name }))}
        classTypes={classTypes ?? []}
      />

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        {/* mini calendario + filtros */}
        <div className="space-y-4">
          <div className="border border-border p-3">
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMonthCursor((m) => addMonths(m ?? new Date(), -1))}
                className="p-1 text-muted-foreground hover:text-foreground"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs capitalize">
                {format(monthCursor, "MMMM yyyy", { locale: es })}
              </span>
              <button
                type="button"
                onClick={() => setMonthCursor((m) => addMonths(m ?? new Date(), 1))}
                className="p-1 text-muted-foreground hover:text-foreground"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center text-[0.6rem] text-muted-foreground">
              {["D", "L", "M", "M", "J", "V", "S"].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {monthGrid.map((d) => (
                <button
                  type="button"
                  key={d.toISOString()}
                  onClick={() => {
                    setSelectedDate(startOfDay(d));
                    setView("day");
                  }}
                  className={cn(
                    "py-1 text-[0.65rem]",
                    !isSameMonth(d, monthCursor ?? new Date()) && "text-muted-foreground/40",
                    isSameDay(d, selectedDate ?? new Date()) && "bg-foreground text-background",
                  )}
                >
                  {format(d, "d")}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {(["day", "week", "month"] as ViewMode[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  "border border-input px-3 py-2 text-[0.7rem] uppercase tracking-[0.12em]",
                  view === v && "bg-foreground text-background",
                )}
              >
                {v === "day" ? "Día" : v === "week" ? "Semana" : "Mes"}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setSelectedDate((d) => {
                  const anchor = d ?? new Date();
                  return view === "day"
                    ? addDays(anchor, -1)
                    : view === "week"
                      ? addWeeks(anchor, -1)
                      : addMonths(anchor, -1);
                })
              }
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-muted-foreground">
              Hoy: {format(new Date(), "d MMM", { locale: es })}
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedDate((d) => {
                  const anchor = d ?? new Date();
                  return view === "day"
                    ? addDays(anchor, 1)
                    : view === "week"
                      ? addWeeks(anchor, 1)
                      : addMonths(anchor, 1);
                })
              }
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* bloques de clase */}
        <div className="space-y-5">
          {multi ? (
            <div className="flex flex-wrap gap-2">
              {[null, ...modules].map((k) => (
                <button
                  key={k ?? "todos"}
                  type="button"
                  onClick={() => setSalon(k)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-[0.66rem] uppercase tracking-[0.14em] transition-colors",
                    salon === k
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:border-foreground hover:text-foreground",
                  )}
                >
                  {k === null ? "Todos los salones" : (MODULE_LABELS[k] ?? k)}
                </button>
              ))}
            </div>
          ) : null}
          {byDay.length === 0 ? (
            <p className="text-muted-foreground">
              Sin horarios en este rango
              {salon ? ` para ${MODULE_LABELS[salon] ?? salon}` : ""}.
            </p>
          ) : null}
          {byDay.map(([dayKey, items]) => (
            <div key={dayKey}>
              <p className="mb-2 text-xs capitalize text-muted-foreground">
                {format(new Date(dayKey + "T00:00:00"), "EEEE d 'de' MMMM", { locale: es })}
              </p>
              <div className={cn("grid gap-3", view === "day" ? "sm:grid-cols-2" : "grid-cols-1")}>
                {items.map((c) => {
                  const counts = bookingCounts?.get(c.id) ?? { reservada: 0, lista_espera: 0 };
                  const full = counts.reservada >= c.capacity;
                  const pct = Math.min(
                    100,
                    Math.round((counts.reservada / Math.max(c.capacity, 1)) * 100),
                  );
                  const avatar = coachAvatar(c.instructor);
                  const color = coachColor(c.coach_id);
                  const kind = classTitle(typeName(c.class_type_id), c.starts_at);
                  const endTime = new Date(
                    new Date(c.starts_at).getTime() + c.duration_min * 60000,
                  );
                  const finished = endTime.getTime() <= now;
                  const inProgress = !finished && new Date(c.starts_at).getTime() <= now;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setOpenClassId(c.id)}
                      className={cn(
                        "flex flex-col gap-2.5 rounded-lg border border-border bg-background p-3.5 text-left shadow-sm transition-colors hover:border-foreground/30 hover:shadow",
                        view !== "day" && "gap-1.5 p-2.5",
                        finished && "border-transparent bg-muted/60 opacity-60 shadow-none",
                        inProgress && "border-emerald-500/60",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {multi && !salon ? (
                            <span
                              className={cn(
                                "mb-1.5 inline-block rounded-full border px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.12em]",
                                MODULE_TAG[c.module_key ?? ""] ??
                                  "border-border bg-muted text-foreground",
                              )}
                            >
                              {MODULE_LABELS[c.module_key ?? ""] ?? c.module_key}
                            </span>
                          ) : null}
                          <p className="text-[0.7rem] uppercase tracking-[0.08em] text-muted-foreground">
                            {format(new Date(c.starts_at), "HH:mm")} – {format(endTime, "HH:mm")} ·{" "}
                            {finished ? "Concluida" : inProgress ? "En curso" : "Clase"}
                          </p>
                          <p className="truncate text-sm font-semibold">
                            {kind ?? MODULE_LABELS[c.module_key ?? ""] ?? c.module_key}
                          </p>
                        </div>

                        <Avatar className="h-8 w-8 shrink-0">
                          {avatar ? <AvatarImage src={avatar} alt="" /> : null}
                          <AvatarFallback className="text-[0.6rem]">
                            {initials(c.instructor)}
                          </AvatarFallback>
                        </Avatar>
                      </div>

                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
                            c.is_tbd &&
                              "border border-dashed border-amber-500 bg-amber-50 text-amber-900",
                          )}
                          style={!c.is_tbd ? coachSwatch(color) : undefined}
                        >
                          <Users className="h-3 w-3" /> {c.is_tbd ? "Por definir" : c.instructor}
                        </span>
                        {c.manual_override && !c.is_tbd ? (
                          <span className="text-[0.62rem] uppercase tracking-[0.08em]">
                            Cambio puntual
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {c.room}
                        </span>
                      </p>

                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              full ? "bg-destructive" : "bg-emerald-500",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={cn(
                            "shrink-0 text-[0.68rem] tabular-nums",
                            full ? "text-destructive" : "text-muted-foreground",
                          )}
                        >
                          {counts.reservada}/{c.capacity}
                        </span>
                      </div>
                      {counts.lista_espera > 0 ? (
                        <span className="w-fit whitespace-nowrap rounded-full bg-amber-500/10 px-2 py-0.5 text-[0.62rem] text-amber-700">
                          +{counts.lista_espera} en espera
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {openClassId ? (
        <ClassDetailDrawer
          classId={openClassId}
          onClose={() => {
            setOpenClassId(null);
            void qc.invalidateQueries({ queryKey: ["admin-schedule-counts"] });
          }}
          coachAvatar={coachAvatar}
          coaches={staffCoaches ?? []}
          classTypes={(classTypes ?? []).map((t) => ({
            id: t.id,
            name: t.name,
            module_key: t.module_key,
          }))}
        />
      ) : null}
    </div>
  );
}

function statusLabel(booking: BookingRow, checkin: { status: string } | undefined) {
  if (checkin?.status === "no_show") return { label: "No asistió", tone: "danger" as const };
  if (checkin) return { label: "Check-in", tone: "success" as const };
  return { label: "Reservado", tone: "muted" as const };
}

const actionBtn =
  "flex min-h-[3.25rem] items-center justify-center border border-input px-3 py-2 text-center text-[0.65rem] uppercase leading-tight tracking-[0.1em] transition-colors hover:bg-muted";
const actionBtnPrimary =
  "flex min-h-[3.25rem] items-center justify-center bg-foreground px-3 py-2 text-center text-[0.65rem] uppercase leading-tight tracking-[0.1em] text-background";

// Nombre a mostrar: cliente con cuenta o invitado sin cuenta.
function personName(r: {
  user_id?: string | null;
  guest_name?: string | null;
  guest_phone?: string | null;
  profile?: { full_name?: string | null; email?: string | null } | undefined;
}) {
  if (!r.user_id && r.guest_name) return r.guest_name;
  return r.profile?.full_name || r.profile?.email || "";
}

function ClassDetailDrawer({
  classId,
  onClose,
  coachAvatar,
  coaches,
  classTypes,
}: {
  classId: string;
  onClose: () => void;
  coachAvatar: (instructor: string) => string | null;
  coaches: { id: string; full_name: string; color: string | null }[];
  classTypes: { id: string; name: string; module_key: string }[];
}) {
  const qc = useQueryClient();

  const { data: cls } = useQuery({
    queryKey: ["admin-schedule-class", classId],
    queryFn: async () => {
      const { data, error } = await supabase.from("classes").select("*").eq("id", classId).single();
      if (error) throw error;
      return data as ClassRow;
    },
  });

  const { data: rows, isLoading } = useQuery({
    queryKey: ["admin-schedule-bookings", classId],
    queryFn: async () => {
      const { data: bookings, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("class_id", classId)
        .order("created_at");
      if (error) throw error;
      // Los invitados sin cuenta no tienen user_id.
      const ids = (bookings ?? []).map((b) => b.user_id).filter((id): id is string => Boolean(id));
      const { data: profiles } = ids.length
        ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
        : { data: [] as { id: string; full_name: string; email: string }[] };
      // Coaches con crédito semanal: recepción no lee sus perfiles.
      const coachIds = (bookings ?? [])
        .filter((b) => b.coach_credit && b.user_id)
        .map((b) => b.user_id as string);
      const { data: coachProfiles } = coachIds.length
        ? await supabase
            .from("staff_profiles")
            .select("user_id, full_name, email")
            .in("user_id", coachIds)
        : { data: [] as { user_id: string | null; full_name: string; email: string }[] };
      const { data: checks } = await supabase
        .from("check_ins")
        .select("*")
        .in(
          "booking_id",
          (bookings ?? []).map((b) => b.id),
        );
      return ((bookings as BookingRow[] | null) ?? []).map((b) => ({
        ...b,
        profile:
          profiles?.find((p) => p.id === b.user_id) ??
          (b.coach_credit
            ? (() => {
                const c = coachProfiles?.find((x) => x.user_id === b.user_id);
                return c ? { full_name: `${c.full_name} (coach)`, email: c.email } : undefined;
              })()
            : undefined),
        checkin: checks?.find((c) => c.booking_id === b.id),
      }));
    },
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["admin-schedule-bookings", classId] });
    void qc.invalidateQueries({ queryKey: ["admin-schedule-counts"] });
  };

  const checkIn = useMutation({
    mutationFn: async (bookingId: string) => {
      const { error } = await supabase
        .from("check_ins")
        .upsert({ booking_id: bookingId, status: "a_tiempo" }, { onConflict: "booking_id" });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const noShow = useMutation({
    mutationFn: async (bookingId: string) => {
      // El monto real ($150 MXN) lo decide el servidor y solo aplica si el
      // cliente tiene membresía activa — este valor es solo informativo.
      const { error } = await supabase.rpc("mark_no_show", {
        _booking_id: bookingId,
        _penalty_cents: 15000,
      });
      if (error) throw error;
      await tryChargePendingNoShowFee(bookingId);
    },
    onSuccess: invalidate,
  });

  // Clases a las que se puede mover a alguien: mismo programa, próximas 2 semanas.
  const { data: moveTargets } = useQuery({
    queryKey: ["admin-move-targets", cls?.module_key, classId],
    enabled: Boolean(cls?.module_key),
    queryFn: async () => {
      const now = new Date();
      const until = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
      const { data, error } = await supabase
        .from("classes")
        .select("id, starts_at, capacity, instructor, is_tbd, class_type_id")
        .eq("module_key", cls!.module_key!)
        .eq("active", true)
        .gt("starts_at", now.toISOString())
        .lt("starts_at", until.toISOString())
        .neq("id", classId)
        .order("starts_at");
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- función fuera de los tipos generados
      const { data: occ } = await (supabase.rpc as any)("class_occupancy_batch", {
        _class_ids: (data ?? []).map((c) => c.id),
      });
      const taken = new Map(
        ((occ ?? []) as { class_id: string; taken: number }[]).map((o) => [o.class_id, o.taken]),
      );
      return (data ?? []).map((c) => ({ ...c, taken: taken.get(c.id) ?? 0 }));
    },
  });

  const moveBooking = useMutation({
    mutationFn: async ({ bookingId, targetId }: { bookingId: string; targetId: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- función nueva, aún no está en los tipos generados
      const { error } = await (supabase.rpc as any)("move_booking", {
        _booking_id: bookingId,
        _target_class_id: targetId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Reservación movida. Conserva su crédito o su clase de membresía.");
      setMovingFor(null);
      invalidate();
      void qc.invalidateQueries({ queryKey: ["admin-move-targets"] });
      void qc.invalidateQueries({ queryKey: ["admin-schedule-bookings"] });
      void qc.invalidateQueries({ queryKey: ["admin-schedule-classes"] });
      void qc.invalidateQueries({ queryKey: ["classes"] });
    },
    onError: (e: Error) =>
      toast.error(
        e.message.includes("CLASS_FULL")
          ? "Esa clase ya está llena."
          : e.message.includes("ALREADY_BOOKED")
            ? "Esa persona ya está en esa clase."
            : e.message.includes("MOVE_WRONG_CREDIT_KIND")
              ? "Su crédito no sirve para esa clase (es de otro tipo)."
              : e.message.includes("DAILY_LIMIT_REACHED")
                ? "Su membresía ya tiene su clase de ese día."
                : e.message.includes("CLASS_PAST")
                  ? "Esa clase ya pasó."
                  : describeError(e, "No se pudo mover."),
      ),
  });

  // Quitar la clase del horario: cancela a quienes queden (se les regresa su
  // crédito o su derecho a reservar ese día) y la oculta. Queda bloqueada para
  // que "Actualizar clases" no la vuelva a publicar.
  const cancelClass = useMutation({
    mutationFn: async () => {
      if (!cls?.module_key) throw new Error("Clase sin programa.");
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Monterrey",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date(cls.starts_at));
      const part = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
      const { data, error } = await supabase.rpc("set_schedule_slot_block", {
        _module_key: cls.module_key,
        _day: `${part("year")}-${part("month")}-${part("day")}`,
        _start_time: `${part("hour")}:${part("minute")}`,
        _blocked: true,
      });
      if (error) throw error;
      return Number(data ?? 0);
    },
    onSuccess: (cancelled) => {
      toast.success(
        cancelled > 0
          ? `Clase quitada del horario. Se canceló a ${cancelled} persona(s) y se les regresó su crédito o su clase del día.`
          : "Clase quitada del horario.",
      );
      void qc.invalidateQueries({ queryKey: ["admin-schedule-classes"] });
      void qc.invalidateQueries({ queryKey: ["admin-schedule-counts"] });
      void qc.invalidateQueries({ queryKey: ["classes"] });
      onClose();
    },
    onError: (e) => toast.error(describeError(e, "No se pudo quitar la clase.")),
  });

  const cancelBooking = useMutation({
    mutationFn: async (bookingId: string) => {
      const { error: refundError } = await supabase.rpc("refund_booking_credit", {
        p_booking_id: bookingId,
        p_reason: "Cancelación desde el panel admin",
      });
      if (refundError) throw refundError;
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelada", seat_number: null })
        .eq("id", bookingId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Reservación cancelada, crédito devuelto.");
      invalidate();
    },
    onError: () => toast.error("No se pudo cancelar."),
  });

  const promoteFromWaitlist = useMutation({
    mutationFn: async ({ bookingId, seat }: { bookingId: string; seat: number | null }) => {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "reservada", seat_number: seat })
        .eq("id", bookingId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Pasó de lista de espera a reservación.");
      invalidate();
    },
    onError: () => toast.error("No se pudo mover (¿ya no hay lugares?)."),
  });

  const refundWaitlist = useMutation({
    mutationFn: async (bookingId: string) => {
      const { error: refundError } = await supabase.rpc("refund_booking_credit", {
        p_booking_id: bookingId,
        p_reason: "No hubo espacio en lista de espera",
      });
      if (refundError) throw refundError;
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelada" })
        .eq("id", bookingId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Crédito devuelto, no hubo espacio.");
      invalidate();
    },
    onError: () => toast.error("No se pudo devolver el crédito."),
  });

  const assignSeat = useMutation({
    mutationFn: async ({ bookingId, seat }: { bookingId: string; seat: number | null }) => {
      const { data, error } = await supabase
        .from("bookings")
        .update({ seat_number: seat })
        .eq("id", bookingId)
        .select("id, seat_number");
      if (error) throw error;
      if (!data || data.length === 0) throw new Error("SIN_PERMISO");
      return data[0];
    },
    onSuccess: (row) => {
      toast.success(row?.seat_number ? `Lugar ${row.seat_number} asignado.` : "Lugar liberado.");
      invalidate();
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && e.message === "SIN_PERMISO"
          ? "No tienes permisos para asignar lugares."
          : "Ese lugar ya está ocupado.",
      ),
  });

  const [showSpotList, setShowSpotList] = useState(true);
  const [showBookMember, setShowBookMember] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editTime, setEditTime] = useState("06:00");
  const [memberQuery, setMemberQuery] = useState("");

  const { data: memberSuggestions } = useQuery({
    queryKey: ["class-book-member-search", memberQuery],
    enabled: memberQuery.trim().length > 1,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .or(`email.ilike.%${memberQuery.trim()}%,full_name.ilike.%${memberQuery.trim()}%`)
        .limit(6);
      return data ?? [];
    },
  });

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const addGuest = useMutation({
    mutationFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- función nueva, aún no está en los tipos generados
      const { error } = await (supabase.rpc as any)("admin_add_guest", {
        _class_id: classId,
        _guest_name: guestName.trim(),
        _guest_phone: guestPhone.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`Lugar apartado para ${guestName.trim()} (invitado).`);
      setGuestName("");
      setGuestPhone("");
      setShowBookMember(false);
      invalidate();
      void qc.invalidateQueries({ queryKey: ["admin-schedule-classes"] });
      void qc.invalidateQueries({ queryKey: ["classes"] });
    },
    onError: (e: Error) =>
      toast.error(
        e.message.includes("CLASS_FULL")
          ? "La clase ya está llena."
          : describeError(e, "No se pudo apartar el lugar."),
      ),
  });

  const bookMember = useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.rpc("admin_book_class", {
        _user_id: userId,
        _class_id: classId,
      });
      if (error) throw error;
      return data as { coach_credit?: boolean } | null;
    },
    onSuccess: (booking) => {
      toast.success(
        booking?.coach_credit
          ? "Coach registrada con su crédito de la semana."
          : "Miembro registrado en la clase.",
      );
      setShowBookMember(false);
      setMemberQuery("");
      invalidate();
    },
    onError: (e: Error) => {
      const creditError = Object.entries(CREDIT_ERRORS).find(([k]) => e.message.includes(k));
      if (creditError) {
        toast.error(creditError[1]);
        return;
      }
      toast.error(
        e.message.includes("CLASS_FULL")
          ? "La clase ya está llena."
          : e.message.includes("ALREADY_BOOKED")
            ? "Esa persona ya tiene esta clase reservada."
            : e.message.includes("COACH_WEEKLY_LIMIT")
              ? "Esta coach ya usó sus clases de esa semana (se renuevan cada domingo)."
              : e.message.includes("COACH_OWN_CLASS")
                ? "Esa clase la imparte ella; no puede tomarla con su crédito."
                : e.message.includes("INSUFFICIENT_TOKENS")
                  ? "No tiene créditos suficientes."
                  : e.message.includes("DAILY_LIMIT_REACHED")
                    ? "Su membresía ya alcanzó el límite de clases de ese día."
                    : e.message.includes("FORBIDDEN")
                      ? "Tu usuario no puede apartar en esta clase."
                      : "No se pudo registrar.",
      );
    },
  });

  // Los cambios de una clase puntual (quién la cubre, tipo, cupo) se marcan
  // como manuales para que "Actualizar clases" no los regrese al patrón.
  const refreshClass = () => {
    invalidate();
    void qc.invalidateQueries({ queryKey: ["admin-schedule-class", classId] });
    void qc.invalidateQueries({ queryKey: ["admin-schedule-classes"] });
    void qc.invalidateQueries({ queryKey: ["classes"] });
    void qc.invalidateQueries({ queryKey: ["app-day-classes"] });
    void qc.invalidateQueries({ queryKey: ["coach-classes"] });
  };

  const editClass = useMutation({
    mutationFn: async (input: {
      room?: string;
      instructor?: string;
      capacity?: number;
      coach_id?: string | null;
      is_tbd?: boolean;
      class_type_id?: string | null;
      start_time?: string;
    }) => {
      const { start_time, ...patch } = input;
      if (start_time) {
        const { error: timeError } = await supabase.rpc("reschedule_class", {
          _class_id: classId,
          _start_time: start_time,
        });
        if (timeError) throw new Error(timeError.message);
        if (Object.keys(patch).length === 0) return;
      }
      const { data, error } = await supabase
        .from("classes")
        .update({ ...patch, manual_override: true })
        .eq("id", classId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) throw new Error("SIN_PERMISO");
    },
    onSuccess: () => {
      toast.success("Clase actualizada. Ya se ve en la página, la app y el perfil del coach.");
      setShowEdit(false);
      refreshClass();
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && (e.message === "SIN_PERMISO" || e.message.includes("FORBIDDEN"))
          ? "No tienes permisos para editar esta clase."
          : e instanceof Error && e.message.includes("CLASS_TIME_TAKEN")
            ? "Ya hay otra clase de este programa a esa hora."
            : "No se pudo editar la clase.",
      ),
  });

  const changeCoach = (value: string) => {
    if (value === "__tbd") {
      editClass.mutate({ coach_id: null, is_tbd: true, instructor: "Coach por anunciar" });
      return;
    }
    const coach = coaches.find((c) => c.id === value);
    if (!coach) return;
    editClass.mutate({ coach_id: coach.id, is_tbd: false, instructor: coach.full_name });
  };
  const moduleTypes = classTypes.filter((t) => t.module_key === cls?.module_key);

  const deleteClass = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("classes").delete().eq("id", classId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Clase borrada.");
      void qc.invalidateQueries({ queryKey: ["admin-schedule-classes"] });
      void qc.invalidateQueries({ queryKey: ["classes"] });
      onClose();
    },
    onError: () => toast.error("No se pudo borrar (¿tiene reservaciones? Cancélalas primero)."),
  });

  const checkInEveryone = useMutation({
    mutationFn: async () => {
      const pending = reserved.filter((r) => !r.checkin);
      for (const r of pending) {
        await supabase
          .from("check_ins")
          .upsert({ booking_id: r.id, status: "a_tiempo" }, { onConflict: "booking_id" });
      }
    },
    onSuccess: () => {
      toast.success("Check-in hecho para todos.");
      invalidate();
    },
  });

  const downloadList = () => {
    const rowsCsv = [
      ["Nombre", "Correo", "Lugar", "Estatus"],
      ...reserved.map((r) => [
        personName(r) + (!r.user_id ? " (invitado)" : ""),
        r.profile?.email ?? r.guest_phone ?? "",
        String(r.seat_number ?? ""),
        statusLabel(r, r.checkin).label,
      ]),
    ];
    const csv = rowsCsv
      .map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lista-${classId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reserved = (rows ?? []).filter((r) => r.status === "reservada");
  const waitlist = (rows ?? []).filter((r) => r.status === "lista_espera");
  const cancelled = (rows ?? []).filter((r) => r.status === "cancelada");

  const capacity = cls?.capacity ?? 10;
  const seatCols = 5;
  const seatRows = Math.ceil(capacity / seatCols);
  const seats = Array.from({ length: seatRows * seatCols }, (_, i) => i + 1).filter(
    (n) => n <= capacity,
  );
  const takenBy = (seat: number) => reserved.find((r) => r.seat_number === seat);
  const [assigningFor, setAssigningFor] = useState<{ id: string; name: string } | null>(null);
  // Mover una reservación a otra clase (por cambio de horario).
  const [movingFor, setMovingFor] = useState<{ id: string; name: string } | null>(null);

  const avatar = cls ? coachAvatar(cls.instructor) : null;

  return (
    <div className="admin-detail fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="h-full w-full max-w-[min(60rem,100vw)] overflow-y-auto overscroll-contain bg-background p-4 sm:p-6 lg:p-9"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-11 w-11">
              {avatar ? <AvatarImage src={avatar} alt="" /> : null}
              <AvatarFallback>{cls ? initials(cls.instructor) : ""}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">
                {cls
                  ? (classTitle(
                      classTypes.find((t) => t.id === cls.class_type_id)?.name,
                      cls.starts_at,
                    ) ??
                    MODULE_LABELS[cls.module_key ?? ""] ??
                    cls.module_key)
                  : ""}{" "}
                · {cls ? format(new Date(cls.starts_at), "HH:mm") : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {cls?.instructor} · {cls?.room} · {reserved.length}/{capacity} ocupado
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {waitlist.length > 0 ? (
              <span className="bg-amber-500/10 px-2.5 py-1 text-[0.65rem] text-amber-700">
                {waitlist.length} en espera
              </span>
            ) : null}
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {cls ? (
          <div className="mb-6 grid gap-3 border border-border bg-muted/30 p-4 sm:grid-cols-2">
            <label className="text-xs">
              <span className="eyebrow">Coach de esta clase (cubrir / cambiar)</span>
              <select
                value={cls.is_tbd ? "__tbd" : (cls.coach_id ?? "")}
                disabled={editClass.isPending}
                onChange={(e) => changeCoach(e.target.value)}
                className="mt-1 w-full border border-input bg-background px-3 py-2.5 text-sm"
              >
                {!cls.coach_id && !cls.is_tbd ? (
                  <option value="">{cls.instructor || "Sin asignar"}</option>
                ) : null}
                <option value="__tbd">
                  Por definir (en la página solo se ve la clase, sin coach)
                </option>
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              <span className="eyebrow">Tipo de clase</span>
              <select
                value={cls.class_type_id ?? ""}
                disabled={editClass.isPending}
                onChange={(e) => editClass.mutate({ class_type_id: e.target.value || null })}
                className="mt-1 w-full border border-input bg-background px-3 py-2.5 text-sm"
              >
                <option value="">Sin tipo</option>
                {moduleTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-[0.68rem] text-muted-foreground sm:col-span-2">
              El cambio aplica solo a esta clase y se respeta aunque se vuelva a actualizar la
              programación.
              {cls.manual_override ? " Esta clase ya tiene un cambio puntual." : ""}
            </p>
          </div>
        ) : null}

        <div className="mb-7 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-2">Acciones de la clase</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setShowBookMember((v) => !v)} className={actionBtnPrimary}>
                + Registrar miembro o invitado
              </button>
              <button
                onClick={() => {
                  if (cls) setEditTime(monterreyTime(cls.starts_at));
                  setShowEdit((v) => !v);
                }}
                className={actionBtn}
              >
                Editar clase
              </button>
              <button onClick={() => setShowSpotList((v) => !v)} className={actionBtn}>
                {showSpotList ? "Ocultar spot list" : "Mostrar spot list"}
              </button>
              <button
                onClick={() => {
                  const n = reserved.length;
                  if (
                    confirm(
                      n > 0
                        ? `¿Quitar esta clase del horario? Hay ${n} reservación(es): se cancelarán y se les regresará su crédito o su clase del día. Si quieres pasarlas a otra clase, usa primero "Mover" en cada persona.`
                        : "¿Quitar esta clase del horario? Ya no se mostrará ni se podrá reservar.",
                    )
                  )
                    cancelClass.mutate();
                }}
                disabled={cancelClass.isPending}
                className={cn(actionBtn, "border-destructive/40 text-destructive")}
              >
                Quitar del horario
              </button>
              <button
                onClick={() => {
                  if (confirm("¿Borrar esta clase? No se puede deshacer.")) deleteClass.mutate();
                }}
                className={cn(actionBtn, "border-destructive/40 text-destructive")}
              >
                Borrar
              </button>
            </div>
          </div>
          <div>
            <p className="eyebrow mb-2">Acciones de cliente</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => checkInEveryone.mutate()}
                disabled={checkInEveryone.isPending}
                className={cn(actionBtn, "disabled:opacity-50")}
              >
                Check-in a todos
              </button>
              <button
                onClick={() => toast("Carga de asistencia por Excel: próximamente.")}
                className={actionBtn}
              >
                Subir asistencia
              </button>
              <button
                onClick={() => toast("Mensajes grupales: próximamente.")}
                className={actionBtn}
              >
                Mensaje grupal
              </button>
              <button onClick={downloadList} className={actionBtn}>
                Descargar lista
              </button>
            </div>
          </div>
        </div>

        {movingFor ? (
          <div className="mb-6 border border-foreground p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Mover a otra clase</p>
                <p className="mt-1 text-sm">{movingFor.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Conserva lo que ya pagó: no se le cobra otro crédito y, si reservó con membresía,
                  sigue contando como su clase del día.
                </p>
              </div>
              <button
                onClick={() => setMovingFor(null)}
                className="text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
              >
                Cerrar
              </button>
            </div>
            <ul className="mt-3 max-h-72 divide-y divide-border overflow-y-auto border-y border-border">
              {(moveTargets ?? []).map((t) => {
                const libres = Math.max(t.capacity - t.taken, 0);
                const label = new Intl.DateTimeFormat("es-MX", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "America/Monterrey",
                }).format(new Date(t.starts_at));
                const tipo = t.class_type_id
                  ? classTypes.find((x) => x.id === t.class_type_id)?.name
                  : null;
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="min-w-0">
                      <span className="block capitalize">{label}</span>
                      <span className="block truncate text-muted-foreground">
                        {[tipo, t.is_tbd ? "Coach por definir" : t.instructor]
                          .filter(Boolean)
                          .join(" · ")}
                        {" · "}
                        {libres} lugar{libres === 1 ? "" : "es"}
                      </span>
                    </span>
                    <button
                      disabled={libres === 0 || moveBooking.isPending}
                      onClick={() =>
                        moveBooking.mutate({ bookingId: movingFor.id, targetId: t.id })
                      }
                      className="shrink-0 border border-input px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.12em] hover:bg-foreground hover:text-background disabled:opacity-40"
                    >
                      {libres === 0 ? "Llena" : "Mover aquí"}
                    </button>
                  </li>
                );
              })}
              {(moveTargets ?? []).length === 0 ? (
                <li className="py-3 text-xs text-muted-foreground">
                  No hay otras clases publicadas de este programa en las próximas 2 semanas.
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}

        {showBookMember ? (
          <div className="relative mb-6 border border-border p-4">
            <p className="eyebrow mb-2">Registrar miembro</p>
            <input
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              placeholder="Buscar por nombre o correo…"
              className="w-full border border-input bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground"
            />
            {(memberSuggestions ?? []).length > 0 ? (
              <ul className="mt-2 divide-y divide-border border border-border">
                {(memberSuggestions ?? []).map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => bookMember.mutate(m.id)}
                      disabled={bookMember.isPending}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-muted disabled:opacity-50"
                    >
                      <span>
                        {m.full_name || "Sin nombre"}{" "}
                        <span className="text-muted-foreground">· {m.email}</span>
                      </span>
                      <span className="text-muted-foreground">Registrar</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Invitado sin cuenta: aparta el lugar con su nombre para que nadie más lo tome. */}
            <form
              className="mt-4 border-t border-border pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                addGuest.mutate();
              }}
            >
              <p className="eyebrow">¿No tiene cuenta? Apartar lugar a invitado</p>
              <p className="mt-1 text-[0.7rem] text-muted-foreground">
                Para quien quiere probar la clase. Ocupa un lugar del cupo y no cobra créditos.
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_10rem_auto]">
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Nombre (ej. Lore)"
                  maxLength={80}
                  className="w-full border border-input bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground"
                />
                <input
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="Teléfono (opcional)"
                  inputMode="tel"
                  maxLength={30}
                  className="w-full border border-input bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground"
                />
                <button
                  type="submit"
                  disabled={!guestName.trim() || addGuest.isPending}
                  className="bg-foreground px-4 py-2 text-[0.62rem] uppercase tracking-[0.14em] text-background disabled:opacity-40"
                >
                  Apartar lugar
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {showEdit && cls ? (
          <form
            className="mb-6 grid gap-3 border border-border p-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const time = `${String(f.get("hour"))}:${String(f.get("minute"))}`;
              const moved = time !== monterreyTime(cls.starts_at);
              if (
                moved &&
                reserved.length > 0 &&
                !confirm(
                  `Esta clase tiene ${reserved.length} reservación(es). Se conservan, pero no se les avisa del cambio de hora automáticamente. ¿Cambiar a las ${timeLabel12(time)}?`,
                )
              )
                return;
              editClass.mutate({
                room: String(f.get("room") || cls.room),
                capacity: Number(f.get("capacity") || cls.capacity),
                ...(moved ? { start_time: time } : {}),
              });
            }}
          >
            <fieldset className="text-xs sm:col-span-2">
              <legend className="eyebrow">Hora de inicio</legend>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <select
                  name="hour"
                  aria-label="Hora"
                  value={editTime.slice(0, 2)}
                  onChange={(e) => setEditTime(`${e.target.value}:${editTime.slice(3, 5)}`)}
                  className="h-11 w-24 border border-input bg-transparent px-3 text-base"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {h} h
                    </option>
                  ))}
                </select>
                <span aria-hidden>:</span>
                <select
                  name="minute"
                  aria-label="Minutos"
                  value={editTime.slice(3, 5)}
                  onChange={(e) => setEditTime(`${editTime.slice(0, 2)}:${e.target.value}`)}
                  className="h-11 w-24 border border-input bg-transparent px-3 text-base"
                >
                  {MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                </select>
                <span className="text-sm text-muted-foreground">{timeLabel12(editTime)}</span>
              </div>
              <p className="mt-1.5 text-muted-foreground">
                Elige cualquier hora y minuto. El cambio aplica solo a esta clase, en este día.
              </p>
            </fieldset>
            <label className="text-xs">
              <span className="eyebrow">Salón</span>
              <input
                name="room"
                defaultValue={cls.room}
                className="mt-1 w-full border border-input bg-transparent px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="eyebrow">Cupo</span>
              <input
                name="capacity"
                type="number"
                min={1}
                defaultValue={cls.capacity}
                className="mt-1 w-full border border-input bg-transparent px-3 py-2 text-sm"
              />
            </label>
            <div className="sm:col-span-2">
              <button className="bg-foreground px-4 py-2 text-[0.65rem] uppercase tracking-[0.1em] text-background">
                Guardar cambios
              </button>
            </div>
          </form>
        ) : null}

        {isLoading ? <p className="text-sm text-muted-foreground">Cargando…</p> : null}

        <div className="mb-6 grid min-w-0 gap-6 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-2">Reservaciones</p>
            <div className="space-y-1.5">
              {reserved.map((r) => {
                const { label, tone } = statusLabel(r, r.checkin);
                return (
                  <div key={r.id} className="border border-border p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 truncate">
                        {r.seat_number ? (
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground text-[0.6rem] text-background">
                            {r.seat_number}
                          </span>
                        ) : null}
                        <span className="truncate">{personName(r)}</span>
                        {!r.user_id ? (
                          <span className="shrink-0 bg-muted px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.1em] text-muted-foreground">
                            Invitado
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 px-1.5 py-0.5 text-[0.6rem]",
                          tone === "success" && "bg-green-500/10 text-green-700",
                          tone === "danger" && "bg-destructive/10 text-destructive",
                          tone === "muted" && "bg-muted text-muted-foreground",
                        )}
                      >
                        {label}
                      </span>
                    </div>
                    {r.seat_number ? (
                      <p className="mt-1 text-[0.6rem] uppercase tracking-[0.1em] text-muted-foreground">
                        Lugar {r.seat_number}
                      </p>
                    ) : null}
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <button
                        onClick={() =>
                          setAssigningFor(
                            assigningFor?.id === r.id
                              ? null
                              : {
                                  id: r.id,
                                  name: personName(r),
                                },
                          )
                        }
                        className={cn(
                          "border px-2 py-1 text-[0.6rem] uppercase",
                          assigningFor?.id === r.id
                            ? "border-foreground bg-foreground text-background"
                            : "border-input",
                        )}
                      >
                        {assigningFor?.id === r.id
                          ? "Elige un lugar…"
                          : r.seat_number
                            ? "Cambiar lugar"
                            : "Asignar lugar"}
                      </button>
                      {r.seat_number ? (
                        <button
                          onClick={() => assignSeat.mutate({ bookingId: r.id, seat: null })}
                          className="border border-input px-2 py-1 text-[0.6rem] uppercase"
                        >
                          Quitar lugar
                        </button>
                      ) : null}
                      {!r.checkin ? (
                        <button
                          onClick={() =>
                            setMovingFor(
                              movingFor?.id === r.id
                                ? null
                                : {
                                    id: r.id,
                                    name: personName(r),
                                  },
                            )
                          }
                          className={cn(
                            "border px-2 py-1 text-[0.6rem] uppercase",
                            movingFor?.id === r.id
                              ? "border-foreground bg-foreground text-background"
                              : "border-input",
                          )}
                        >
                          Mover
                        </button>
                      ) : null}
                      {!r.checkin ? (
                        <>
                          <button
                            onClick={() => checkIn.mutate(r.id)}
                            className="border border-input px-2 py-1 text-[0.6rem] uppercase"
                          >
                            Check-in
                          </button>
                          <button
                            onClick={() => noShow.mutate(r.id)}
                            className="border border-input px-2 py-1 text-[0.6rem] uppercase"
                          >
                            No asistió
                          </button>
                          <button
                            onClick={() => cancelBooking.mutate(r.id)}
                            className="border border-input px-2 py-1 text-[0.6rem] uppercase text-destructive"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              {reserved.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sin reservaciones.</p>
              ) : null}
            </div>
          </div>

          <div>
            <p className="eyebrow mb-2">Lista de espera</p>
            <div className="space-y-1.5">
              {waitlist.map((r) => (
                <div key={r.id} className="border border-border p-2 text-xs">
                  <p className="truncate">{personName(r)}</p>
                  <div className="mt-1.5 flex gap-1.5">
                    <button
                      disabled={reserved.length >= capacity}
                      onClick={() => promoteFromWaitlist.mutate({ bookingId: r.id, seat: null })}
                      className="border border-input px-2 py-1 text-[0.6rem] uppercase disabled:opacity-40"
                    >
                      Pasar a clase
                    </button>
                    <button
                      onClick={() => refundWaitlist.mutate(r.id)}
                      className="border border-input px-2 py-1 text-[0.6rem] uppercase text-destructive"
                    >
                      Sin espacio · devolver
                    </button>
                  </div>
                </div>
              ))}
              {waitlist.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sin lista de espera.</p>
              ) : null}
            </div>
          </div>

          <div>
            <p className="eyebrow mb-2">Canceladas</p>
            <div className="space-y-1.5">
              {cancelled.map((r) => (
                <div key={r.id} className="border border-border p-2 text-xs text-muted-foreground">
                  {personName(r)}
                  <span className="ml-1 text-[0.6rem]">· crédito devuelto</span>
                </div>
              ))}
              {cancelled.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sin cancelaciones.</p>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <p className="eyebrow mb-2">Mapa de lugares</p>
          {assigningFor ? (
            <p className="mb-2 text-xs text-foreground">
              Elige un lugar libre para <strong>{assigningFor.name}</strong>.{" "}
              <button onClick={() => setAssigningFor(null)} className="underline">
                cancelar
              </button>
            </p>
          ) : null}
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${seatCols}, minmax(0, 1fr))` }}
          >
            {seats.map((seat) => {
              const owner = takenBy(seat);
              const clickable = Boolean(assigningFor) && (!owner || owner.id === assigningFor?.id);
              return (
                <button
                  key={seat}
                  type="button"
                  disabled={!clickable && !owner}
                  onClick={() => {
                    if (!assigningFor) return;
                    if (owner && owner.id !== assigningFor.id) {
                      toast.error("Ese lugar ya está ocupado.");
                      return;
                    }
                    assignSeat.mutate({ bookingId: assigningFor.id, seat });
                    setAssigningFor(null);
                  }}
                  title={owner ? owner.profile?.full_name || owner.profile?.email || "" : "Libre"}
                  className={cn(
                    "relative flex aspect-square flex-col items-center justify-center gap-0.5 border p-1 text-center text-[0.6rem] leading-tight transition-colors",
                    owner
                      ? "border-transparent bg-foreground text-background"
                      : clickable
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/25"
                        : "border-emerald-500/40 bg-emerald-500/5 text-emerald-700/70",
                  )}
                >
                  <span className="text-[0.65rem] font-medium">{seat}</span>
                  {owner ? (
                    <>
                      <span className="line-clamp-2 w-full px-0.5">
                        {owner.profile?.full_name || owner.profile?.email || ""}
                      </span>
                      <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-background/80" />
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[0.65rem] text-muted-foreground">
            Verde = libre · oscuro con punto = ocupado (aparece el nombre). Dale clic a "Asignar
            lugar" junto a la persona en Reservaciones y luego elige un recuadro verde; el número
            queda guardado en su reservación.
          </p>
        </div>
      </div>
    </div>
  );
}
