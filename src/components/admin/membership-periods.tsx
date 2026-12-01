import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { describeError } from "@/lib/describe-error";

// ============================================================================
// VIGENCIA — en la ficha del cliente (panel admin): periodos de membresía
// (actual, por iniciar y vencidos recientes) con inicio/fin editables para
// extender o reducir. Si se mueve el fin de un periodo, los periodos
// siguientes ya pagados se recorren los mismos días (lo hace la base).
// ============================================================================

type Period = {
  transaction_id: string;
  plan_name: string;
  starts_at: string;
  ends_at: string;
  payment_method: string | null;
  amount_cents: number;
  created_at: string;
};

const TZ = "America/Monterrey";

/** Fecha local de Monterrey en formato YYYY-MM-DD (para <input type="date">). */
const toLocalDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));

const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(iso));

const addDays = (ymd: string, days: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Días que faltan para el vencimiento (0 = vence hoy, negativo = ya venció). */
const daysLeft = (endsIso: string) => {
  const today = toLocalDate(new Date().toISOString());
  const end = toLocalDate(endsIso);
  return Math.round(
    (new Date(`${end}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86400000,
  );
};

function periodState(p: Period): { label: string; tone: string } {
  const now = Date.now();
  if (new Date(p.ends_at).getTime() < now)
    return { label: "Vencida", tone: "bg-muted text-muted-foreground" };
  if (new Date(p.starts_at).getTime() > now)
    return { label: "Por iniciar", tone: "bg-amber-500/10 text-amber-700" };
  const d = daysLeft(p.ends_at);
  if (d <= 3)
    return {
      label: d <= 0 ? "Vence hoy" : `Vence en ${d} ${d === 1 ? "día" : "días"}`,
      tone: "bg-destructive/10 text-destructive",
    };
  return { label: `Activa · ${d} días`, tone: "bg-green-500/10 text-green-700" };
}

export function MembershipPeriodsCard({ clientId }: { clientId: string }) {
  const qc = useQueryClient();
  const periods = useQuery({
    queryKey: ["client-membership-periods", clientId],
    queryFn: async (): Promise<Period[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- función nueva aún no está en los tipos generados
      const { data, error } = await (supabase.rpc as any)("client_membership_periods", {
        _user_id: clientId,
      });
      if (error) throw error;
      return (data ?? []) as Period[];
    },
  });

  const rows = periods.data ?? [];
  if (periods.isLoading || rows.length === 0) return null;

  return (
    <div className="border border-border p-5">
      <p className="eyebrow">Vigencia de membresía</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Cambia las fechas para extender o reducir el periodo. Si mueves el fin, las renovaciones ya
        pagadas se recorren los mismos días.
      </p>
      <ul className="mt-3 space-y-3">
        {rows.map((p) => (
          <PeriodRow
            key={p.transaction_id}
            period={p}
            onSaved={() => {
              for (const key of [
                "client-membership-periods",
                "membership-status",
                "renewal-status",
                "client-detail-purchases",
              ]) {
                void qc.invalidateQueries({ queryKey: [key, clientId] });
              }
              void qc.invalidateQueries({ queryKey: ["admin-clients"] });
            }}
          />
        ))}
      </ul>
    </div>
  );
}

function PeriodRow({ period, onSaved }: { period: Period; onSaved: () => void }) {
  const origStart = toLocalDate(period.starts_at);
  const origEnd = toLocalDate(period.ends_at);
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState(origStart);
  const [end, setEnd] = useState(origEnd);
  const state = periodState(period);

  const save = useMutation({
    mutationFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- función nueva aún no está en los tipos generados
      const { error } = await (supabase.rpc as any)("admin_set_membership_period", {
        _transaction_id: period.transaction_id,
        _starts_on: start,
        _ends_on: end,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Vigencia actualizada.");
      setEditing(false);
      onSaved();
    },
    onError: (e) => {
      const msg = String((e as { message?: string })?.message ?? "");
      toast.error(
        msg.includes("END_BEFORE_START")
          ? "La fecha de fin no puede ser antes del inicio."
          : describeError(e, "No se pudo actualizar la vigencia."),
      );
    },
  });

  const changed = start !== origStart || end !== origEnd;
  const deltaDays = Math.round(
    (new Date(`${end}T12:00:00Z`).getTime() - new Date(`${origEnd}T12:00:00Z`).getTime()) /
      86400000,
  );

  return (
    <li className="border border-border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0">{period.plan_name}</p>
        <span className={`rounded-full px-2 py-0.5 text-[0.65rem] ${state.tone}`}>
          {state.label}
        </span>
      </div>
      {!editing ? (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground">
            {fmtDate(period.starts_at)} – {fmtDate(period.ends_at)}
          </p>
          <button
            onClick={() => {
              setStart(origStart);
              setEnd(origEnd);
              setEditing(true);
            }}
            className="border border-input px-2 py-1 text-[0.58rem] uppercase tracking-[0.12em] hover:border-foreground"
          >
            Ajustar
          </button>
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">
                Inicia
              </span>
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="mt-1 w-full border border-input bg-background px-2 py-1.5 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">
                Vence
              </span>
              <input
                type="date"
                value={end}
                min={start}
                onChange={(e) => setEnd(e.target.value)}
                className="mt-1 w-full border border-input bg-background px-2 py-1.5 text-sm"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1">
            {[-7, -1, 1, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setEnd((cur) => addDays(cur, d))}
                className="border border-input px-2 py-1 text-xs hover:border-foreground"
              >
                {d > 0 ? `+${d}` : d} {Math.abs(d) === 1 ? "día" : "días"}
              </button>
            ))}
          </div>
          {deltaDays !== 0 ? (
            <p className="text-xs text-muted-foreground">
              {deltaDays > 0 ? `Se extiende ${deltaDays}` : `Se reduce ${Math.abs(deltaDays)}`}{" "}
              {Math.abs(deltaDays) === 1 ? "día" : "días"}.
            </p>
          ) : null}
          <div className="flex gap-2">
            <button
              onClick={() => save.mutate()}
              disabled={!changed || save.isPending || end < start}
              className="border border-foreground bg-foreground px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.12em] text-background disabled:opacity-50"
            >
              {save.isPending ? "Guardando…" : "Guardar"}
            </button>
            <button
              onClick={() => setEditing(false)}
              disabled={save.isPending}
              className="border border-input px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.12em] hover:border-foreground"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
