export type MonsterSize = "tiny" | "medium" | "large";

export type MonsterVerdict = {
  hatched: boolean;
  deltaSeconds: number;
  size: MonsterSize | null;
};

export function getMonsterVerdict(
  productiveSeconds: number,
  lostSeconds: number,
): MonsterVerdict {
  const deltaSeconds = Math.max(0, lostSeconds - productiveSeconds);

  if (deltaSeconds === 0) {
    return { hatched: false, deltaSeconds: 0, size: null };
  }

  if (deltaSeconds <= 5 * 60) {
    return { hatched: true, deltaSeconds, size: "tiny" };
  }

  if (deltaSeconds <= 20 * 60) {
    return { hatched: true, deltaSeconds, size: "medium" };
  }

  return { hatched: true, deltaSeconds, size: "large" };
}

export function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return [hours, minutes, seconds]
      .map((part) => String(part).padStart(2, "0"))
      .join(":");
  }

  return [minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

export function formatHumanMinutes(totalSeconds: number): string {
  if (totalSeconds < 60) return "меньше минуты";
  const minutes = Math.round(totalSeconds / 60);
  return `${minutes} мин`;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  return () => {
    let next = (seed += 0x6d2b79f5);
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function cubicPoint(
  start: number,
  controlOne: number,
  controlTwo: number,
  end: number,
  t: number,
) {
  const inverse = 1 - t;
  return (
    inverse ** 3 * start +
    3 * inverse ** 2 * t * controlOne +
    3 * inverse * t ** 2 * controlTwo +
    t ** 3 * end
  );
}

export type LeafModel = {
  x: number;
  y: number;
  stemX: number;
  stemY: number;
  side: -1 | 1;
  rotation: number;
  size: number;
  revealAt: number;
  color: string;
};

export type PlantModel = {
  sway: number;
  flowerColor: string;
  leafColor: string;
  leaves: LeafModel[];
};

const leafPalettes = [
  ["#3f7957", "#78a966"],
  ["#2f7165", "#68a58b"],
  ["#537948", "#9aad63"],
];

const flowerColors = ["#f0a06b", "#e7bf55", "#d98ba1", "#a899d8"];

export function buildPlantModel(seedValue: string): PlantModel {
  const random = mulberry32(hashString(seedValue));
  const palette = leafPalettes[Math.floor(random() * leafPalettes.length)];
  const leafCount = 9 + Math.floor(random() * 5);
  const sway = random() * 24 - 12;
  const leaves: LeafModel[] = [];

  for (let index = 0; index < leafCount; index += 1) {
    const t = (index + 1) / (leafCount + 2);
    const side: -1 | 1 = index % 2 === 0 ? -1 : 1;
    const stemX = cubicPoint(150, 146 - sway / 2, 152 + sway, 150 + sway, t);
    const stemY = cubicPoint(238, 190, 124, 66, t);
    const branchLength = 13 + random() * 9;
    leaves.push({
      x: stemX + side * branchLength,
      y: stemY - 2 - random() * 4,
      stemX,
      stemY,
      side,
      rotation: side * (random() * 11 - 5.5),
      size: 0.78 + random() * 0.48,
      // The extra headroom ensures the growing tip is already above the
      // entire leaf blade before the leaf becomes visible.
      revealAt: Math.min(0.985, 0.19 + t * 0.91),
      color: palette[index % palette.length],
    });
  }

  return {
    sway,
    flowerColor: flowerColors[Math.floor(random() * flowerColors.length)],
    leafColor: palette[0],
    leaves,
  };
}
