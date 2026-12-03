import { describe, expect, it } from "vitest";
import { monterreyTime, timeLabel12 } from "./class-time";

describe("hora de una clase para editarla", () => {
  it("lee la hora en Monterrey aunque en UTC sea otro día", () => {
    // 19:10 en Monterrey = 01:10 UTC del día siguiente.
    expect(monterreyTime("2026-12-08T01:10:00Z")).toBe("19:10");
  });
  it("muestra la hora elegida en formato de 12 horas", () => {
    expect(timeLabel12("00:05")).toBe("12:05 a. m.");
    expect(timeLabel12("18:15")).toBe("6:15 p. m.");
  });
});

describe("selector de hora", () => {
  it("suma y resta minutos sin salirse del día", async () => {
    const { fromMinutes, toMinutes } = await import("./class-time");
    expect(fromMinutes(toMinutes("07:55") + 10)).toBe("08:05");
    expect(fromMinutes(toMinutes("00:00") - 5)).toBe("23:55");
  });
  it("convierte de 12 a 24 horas", async () => {
    const { from12 } = await import("./class-time");
    expect(from12(12, 0, false)).toBe("00:00");
    expect(from12(12, 30, true)).toBe("12:30");
    expect(from12(7, 5, true)).toBe("19:05");
  });
});
