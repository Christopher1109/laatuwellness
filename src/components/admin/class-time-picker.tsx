import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { from12, fromMinutes, timeLabel12, toMinutes } from "@/lib/class-time";

const QUICK_MINUTES = [0, 15, 30, 45];

/**
 * Selector de hora de inicio para una clase publicada.
 * Muestra la hora en grande (formato 12 h), con flechas para subir/bajar,
 * a. m./p. m., atajos de minutos y se puede escribir cualquier minuto.
 * Envía "hour" y "minute" (24 h) como campos ocultos del formulario.
 */
export function ClassTimePicker({
  value,
  original,
  onChange,
}: {
  value: string; // "HH:mm" 24 h
  original: string; // hora actual de la clase, para mostrar el cambio
  onChange: (time: string) => void;
}) {
  const total = toMinutes(value);
  const h24 = Math.floor(total / 60);
  const minute = total % 60;
  const pm = h24 >= 12;
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const changed = value !== original;

  const step = (delta: number) => onChange(fromMinutes(total + delta));

  return (
    <div className="border border-border bg-muted/30">
      <input type="hidden" name="hour" value={value.slice(0, 2)} />
      <input type="hidden" name="minute" value={value.slice(3, 5)} />

      <div className="flex items-center justify-center gap-2 px-3 py-5 sm:gap-4">
        <TimeUnit
          label="Hora"
          value={hour12}
          min={1}
          max={12}
          onUp={() => step(60)}
          onDown={() => step(-60)}
          onType={(n) => onChange(from12(n, minute, pm))}
        />
        <span
          aria-hidden
          className="pb-1 font-[family-name:var(--font-display)] text-4xl font-light text-muted-foreground sm:text-5xl"
        >
          :
        </span>
        <TimeUnit
          label="Minutos"
          value={minute}
          min={0}
          max={59}
          pad
          onUp={() => step(5)}
          onDown={() => step(-5)}
          onType={(n) => onChange(fromMinutes(h24 * 60 + n))}
        />

        <div
          role="radiogroup"
          aria-label="a. m. o p. m."
          className="ml-1 flex flex-col border border-input bg-background sm:ml-3"
        >
          {[
            { key: false, label: "a. m." },
            { key: true, label: "p. m." },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              role="radio"
              aria-checked={pm === opt.key}
              onClick={() => onChange(from12(hour12, minute, opt.key))}
              className={cn(
                "min-h-11 px-3 text-[0.65rem] uppercase tracking-[0.14em] transition-colors",
                pm === opt.key
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-3 py-3">
        <span className="eyebrow mb-1 w-full text-muted-foreground sm:mb-0 sm:mr-1 sm:w-auto">
          Minutos
        </span>
        {QUICK_MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onChange(fromMinutes(h24 * 60 + m))}
            className={cn(
              "min-h-10 flex-1 border px-2 sm:min-w-12 sm:flex-none text-xs tabular-nums transition-colors",
              minute === m
                ? "border-foreground bg-foreground text-background"
                : "border-input bg-background hover:bg-muted",
            )}
          >
            :{String(m).padStart(2, "0")}
          </button>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
        <button
          type="button"
          onClick={() => step(-1)}
          className="min-h-10 flex-1 border border-input bg-background px-2 text-xs tabular-nums hover:bg-muted sm:flex-none sm:px-2.5"
          aria-label="Restar un minuto"
        >
          −1
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          className="min-h-10 flex-1 border border-input bg-background px-2 text-xs tabular-nums hover:bg-muted sm:flex-none sm:px-2.5"
          aria-label="Sumar un minuto"
        >
          +1
        </button>
      </div>

      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs">
        {changed ? (
          <>
            <span>
              <span className="text-muted-foreground line-through">{timeLabel12(original)}</span>
              <span className="mx-2 text-muted-foreground">→</span>
              <span className="font-medium">{timeLabel12(value)}</span>
            </span>
            <button
              type="button"
              onClick={() => onChange(original)}
              className="inline-flex items-center gap-1 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" aria-hidden /> Restablecer
            </button>
          </>
        ) : (
          <span className="text-muted-foreground">Hora actual: {timeLabel12(original)}</span>
        )}
      </div>
    </div>
  );
}

function TimeUnit({
  label,
  value,
  min,
  max,
  pad = false,
  onUp,
  onDown,
  onType,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  pad?: boolean;
  onUp: () => void;
  onDown: () => void;
  onType: (n: number) => void;
}) {
  const shown = pad ? String(value).padStart(2, "0") : String(value);
  const [draft, setDraft] = useState(shown);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(shown);
  }, [shown, editing]);

  const commit = () => {
    setEditing(false);
    const n = Number.parseInt(draft, 10);
    if (Number.isFinite(n) && n >= min && n <= max) onType(n);
    else setDraft(shown);
  };

  const arrow =
    "flex h-9 w-full items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

  return (
    <div className="flex w-[4.5rem] flex-col items-center sm:w-20">
      <button
        type="button"
        onClick={onUp}
        className={arrow}
        aria-label={`Subir ${label.toLowerCase()}`}
      >
        <ChevronUp className="h-5 w-5" />
      </button>
      <input
        aria-label={label}
        inputMode="numeric"
        maxLength={2}
        value={draft}
        onFocus={(e) => {
          setEditing(true);
          e.currentTarget.select();
        }}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 2))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            onUp();
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            onDown();
          }
        }}
        className="w-full bg-transparent text-center font-[family-name:var(--font-display)] text-5xl font-light tabular-nums leading-none tracking-tight outline-none focus:bg-background focus:ring-1 focus:ring-foreground sm:text-6xl"
      />
      <span className="mt-1 text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
      <button
        type="button"
        onClick={onDown}
        className={arrow}
        aria-label={`Bajar ${label.toLowerCase()}`}
      >
        <ChevronDown className="h-5 w-5" />
      </button>
    </div>
  );
}
