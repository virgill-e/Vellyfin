import { describe, expect, it } from "vitest";
import { isHolidaySeason } from "../../app/utils/season";

describe("isHolidaySeason", () => {
  it("est actif du 1er décembre au 6 janvier", () => {
    expect(isHolidaySeason(new Date(2026, 11, 1))).toBe(true);
    expect(isHolidaySeason(new Date(2026, 11, 25))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 6, 23, 59))).toBe(true);
  });

  it("est inactif le reste de l'année", () => {
    expect(isHolidaySeason(new Date(2026, 10, 30))).toBe(false);
    expect(isHolidaySeason(new Date(2027, 0, 7))).toBe(false);
    expect(isHolidaySeason(new Date(2027, 6, 14))).toBe(false);
  });
});
