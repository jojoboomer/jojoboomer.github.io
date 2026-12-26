import type { ExperienceEntry } from "../../types/experience";

export const ORBIT_VIEWBOX = 600;

const OUTER_RADIUS = 252;
const INNER_RADIUS_FLOOR = 72;
const PREFERRED_RING_STEP = 74;
const SINGLE_RING_RADIUS = 148;
const START_ANGLE = 160;
const GOLDEN_ANGLE = 137.508;
const REFERENCE_RADIUS = 74;
const BASE_DURATION = 55;
const SPEED_EXPONENT = 1.2;
const LABEL_OVERFLOW_THRESHOLD = 6;
const LABEL_TILT_DEG = 18;

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export type OrbitDirection = "same" | "alternate";

export interface OrbitEvent extends ExperienceEntry {
  id: string;
  index: number;
  year: string;
  dx: number;
  dy: number;
}

export interface OrbitRing {
  year: string;
  index: number;
  radius: number;
  percent: number;
  duration: number;
  direction: "normal" | "reverse";
  labelX: number;
  labelY: number;
  nodes: OrbitEvent[];
}

export interface OrbitLayout {
  events: OrbitEvent[];
  rings: OrbitRing[];
}

export interface OrbitLayoutOptions {
  speed?: number;
  direction?: OrbitDirection;
}

const round = (value: number, precision = 3) => {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
};

const parsePeriod = (period: string, inputOrder: number) => {
  const yearMatch = period.match(/\b(\d{4})\b/);
  const year = yearMatch?.[1] ?? "Undated";
  const lowerPeriod = period.toLowerCase();
  const monthIndex = MONTHS.findIndex((month) =>
    new RegExp(`\\b${month}`).test(lowerPeriod),
  );
  const hasYear = yearMatch !== null;
  const sortKey = hasYear
    ? Number(year) * 12 + Math.max(monthIndex, 0)
    : Number.MAX_SAFE_INTEGER;

  return { year, sortKey, inputOrder };
};

/**
 * Distribute radii between the centre and the outer edge.
 * 1 ring sits at 148, 2 at 148/222, 3 at 74/148/222 and larger sets
 * compress evenly down to the inner floor so the viewBox never overflows.
 */
const buildRadii = (count: number): number[] => {
  if (count <= 0) return [];
  if (count === 1) return [SINGLE_RING_RADIUS];

  const innerRadius = Math.max(
    INNER_RADIUS_FLOOR,
    OUTER_RADIUS - PREFERRED_RING_STEP * (count - 1),
  );
  const step = (OUTER_RADIUS - innerRadius) / (count - 1);

  return Array.from(
    { length: count },
    (_, index) => innerRadius + step * index,
  );
};

/**
 * Turns a flat list of experience entries into a chronological ring layout.
 * Rings are derived from the years found in `period`, so adding, removing or
 * reordering entries (or having several entries in the same year) needs no
 * changes to the component or its styles.
 */
export const buildOrbitLayout = (
  items: ExperienceEntry[],
  options: OrbitLayoutOptions = {},
): OrbitLayout => {
  const speed =
    Number.isFinite(options.speed) && (options.speed ?? 0) > 0
      ? (options.speed as number)
      : 1;
  const alternate = options.direction === "alternate";

  const ordered = items
    .map((item, inputOrder) => ({
      item,
      ...parsePeriod(item.period, inputOrder),
    }))
    .sort((a, b) => a.sortKey - b.sortKey || a.inputOrder - b.inputOrder);

  const years: string[] = [];
  for (const entry of ordered) {
    if (!years.includes(entry.year)) years.push(entry.year);
  }

  const radii = buildRadii(years.length);
  const events: OrbitEvent[] = [];

  const rings: OrbitRing[] = years.map((year, ringIndex) => {
    const radius = radii[ringIndex];
    const percent = (radius / ORBIT_VIEWBOX) * 100;
    const ringEntries = ordered.filter((entry) => entry.year === year);
    const stepAngle = 360 / ringEntries.length;
    const startAngle = START_ANGLE + ringIndex * GOLDEN_ANGLE;

    const nodes = ringEntries.map((entry, eventOffset) => {
      const angle = startAngle + eventOffset * stepAngle;
      const radians = (angle * Math.PI) / 180;
      const index = events.length;
      const event: OrbitEvent = {
        ...entry.item,
        id: `orbit-event-${index}`,
        index,
        year,
        dx: round(Math.sin(radians) * percent),
        dy: round(-Math.cos(radians) * percent),
      };
      events.push(event);
      return event;
    });

    const labelTilt =
      years.length > LABEL_OVERFLOW_THRESHOLD
        ? ringIndex % 2 === 0
          ? -LABEL_TILT_DEG
          : LABEL_TILT_DEG
        : 0;
    const labelRadians = (labelTilt * Math.PI) / 180;
    const duration = Math.max(
      4,
      round(
        (BASE_DURATION * Math.pow(radius / REFERENCE_RADIUS, SPEED_EXPONENT)) /
          speed,
        1,
      ),
    );

    return {
      year,
      index: ringIndex,
      radius,
      percent: round(percent),
      duration,
      direction: alternate && ringIndex % 2 === 1 ? "reverse" : "normal",
      labelX: round(Math.sin(labelRadians) * percent),
      labelY: round(-Math.cos(labelRadians) * percent),
      nodes,
    };
  });

  return { events, rings };
};
