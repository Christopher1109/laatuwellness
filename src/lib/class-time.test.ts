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
