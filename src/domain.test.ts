import { describe, expect, it } from "vitest";
import {
  buildPlantModel,
  formatClock,
  getMonsterVerdict,
} from "./domain";

describe("getMonsterVerdict", () => {
  it("does not hatch a monster when focus wins", () => {
    expect(getMonsterVerdict(20 * 60, 15 * 60)).toEqual({
      hatched: false,
      deltaSeconds: 0,
      size: null,
    });
  });

  it("uses the agreed size boundaries", () => {
    expect(getMonsterVerdict(10 * 60, 15 * 60).size).toBe("tiny");
    expect(getMonsterVerdict(10 * 60, 30 * 60).size).toBe("medium");
    expect(getMonsterVerdict(10 * 60, 30 * 60 + 1).size).toBe("large");
  });
});

describe("formatClock", () => {
  it("formats short and long durations", () => {
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(3661)).toBe("01:01:01");
  });
});

describe("buildPlantModel", () => {
  it("is deterministic for the same day and goal", () => {
    expect(buildPlantModel("2026-07-13:Write tests")).toEqual(
      buildPlantModel("2026-07-13:Write tests"),
    );
  });

  it("creates distinct plants for different seeds", () => {
    expect(buildPlantModel("alpha")).not.toEqual(buildPlantModel("beta"));
  });

  it("reveals every leaf only after the stem has grown past it", () => {
    const plant = buildPlantModel("attached-leaves");
    expect(plant.leaves.every((leaf) => leaf.revealAt >= 0.2)).toBe(true);
    expect(plant.leaves.every((leaf) => leaf.revealAt < 1)).toBe(true);
  });
});
