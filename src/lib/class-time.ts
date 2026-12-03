/** Hora local de Monterrey ("HH:mm") de una clase, para editarla. */
export function monterreyTime(startsAt: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Monterrey",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(startsAt));
  const part = (t: string) => parts.find((x) => x.type === t)?.value ?? "00";
  return `${part("hour")}:${part("minute")}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

export const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
export const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));

/** "07:05" → "7:05 a. m." para que el equipo confirme la hora elegida. */
export function timeLabel12(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m)} ${h < 12 ? "a. m." : "p. m."}`;
}

/** "HH:mm" → minutos desde medianoche. */
export function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Minutos desde medianoche → "HH:mm" (se queda dentro del mismo día). */
export function fromMinutes(total: number): string {
  const day = 24 * 60;
  const t = ((Math.round(total) % day) + day) % day;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

/** Hora de 12 h + a. m./p. m. → "HH:mm" de 24 h. */
export function from12(hour12: number, minute: number, pm: boolean): string {
  const h = (hour12 % 12) + (pm ? 12 : 0);
  return `${pad(h)}:${pad(minute)}`;
}
