/**
 * A few blocks of Baltimore in typed characters: rowhouses with marble steps,
 * the Bromo Seltzer tower, and the Domino Sugars sign across the harbor. It
 * keeps Baltimore's time, so the windows and the sign light up after dark.
 */

/** Light mode's colour, then dark mode's. */
const INKS = {
  line: ["#000000", "#ffffff"],
  faint: ["#8a8a8a", "#8c8c8c"],
  red: ["#c01f1f", "#ff7a70"],
  orange: ["#d43d00", "#ff8f5c"],
  green: ["#00803c", "#5fd08d"],
  teal: ["#00768f", "#5cc8de"],
  purple: ["#6a35d9", "#b39bff"],
  brown: ["#7a5200", "#d9ab57"],
  blue: ["#0000ee", "#8fa0ff"],
  gold: ["#c98a00", "#ffd75e"],
} as const;

export type Ink = keyof typeof INKS;
export const inkFor = (ink: Ink, dark: boolean) => INKS[ink][dark ? 1 : 0];

type Cell = { character: string; ink: Ink };

export const ROWS = 15;
/** The row the buildings stand on. */
const PAVEMENT = 12;
const HOUSE = 9;
const TOWER = 9;
const SIGN = 14;

const TALL = [
  ".=======.",
  '|"""""""|',
  "|[_] [_]|",
  "|       |",
  "|[_] [_]|",
  "|       |",
  "|[_] .-.|",
  "|    | ||",
  "|    |_||",
];
const SHORT = [...TALL.slice(0, 4), ...TALL.slice(6)];

const HOUSES: { art: string[]; ink: Ink }[] = [
  { art: SHORT, ink: "red" },
  { art: TALL, ink: "teal" },
  { art: SHORT, ink: "orange" },
  { art: TALL, ink: "purple" },
  { art: SHORT, ink: "green" },
];

const BROMO = [
  " n_n_n_n ",
  " |     | ",
  "/_______\\",
  " |.---.| ",
  " |(   )| ",
  " |'---'| ",
  " | : : | ",
  " | : : | ",
  " | : : | ",
  " | : : | ",
  " | : : | ",
  " |_____| ",
];

const DOMINO = [
  ".------------.",
  "|   Domino   |",
  "|   Sugars   |",
  "'-|--|--|--|-'",
  "  |::::::::|_ ",
  "  |::::::::|:|",
];

const TAXI = ["   _nn_   ", " _|_[]_|__", " \\_______/"];
const CLOUD = ["  .--.   ", " (    ).  ", "(___.___) "];
const SUN = ["\\|/", "-O-", "/|\\"];
const MOON = [" .-.", "( ( ", " '-'"];

/** How high the sun is over Baltimore, in degrees. */
function sunHeight(now: Date) {
  const rad = Math.PI / 180;
  const days = now.getTime() / 864e5 - 10957.5;
  const mean = (357.528 + 0.9856003 * days) * rad;
  const along =
    (280.46 +
      0.9856474 * days +
      1.915 * Math.sin(mean) +
      0.02 * Math.sin(2 * mean)) *
    rad;
  const tilt = 23.439 * rad;
  const up = Math.asin(Math.sin(tilt) * Math.sin(along));
  const east = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along));
  const hour = (280.46062 + 360.98564737 * days - 76.61) * rad - east;
  const latitude = 39.29 * rad;
  return (
    Math.asin(
      Math.sin(latitude) * Math.sin(up) +
        Math.cos(latitude) * Math.cos(up) * Math.cos(hour),
    ) / rad
  );
}

export class Street {
  cells: (Cell | undefined)[] = [];
  /** Where the crab is heading, when someone is pointing at the street. */
  pointer: number | undefined;

  private frame = 0;
  private crab = { x: 6, to: 20, wait: 0, cheer: 0 };

  constructor(public columns: number) {}

  /** The crab puts its claws up. */
  cheer() {
    this.crab.cheer = 12;
  }

  /** Moves everything on by a step, about an eighth of a second. */
  step() {
    this.frame++;
    const crab = this.crab;
    if (crab.cheer > 0) crab.cheer--;
    const last = this.columns - 9;
    const to = Math.max(0, Math.min(last, Math.round(this.pointer ?? crab.to)));
    if (crab.x !== to) crab.x += Math.sign(to - crab.x);
    else if (this.pointer === undefined && ++crab.wait > 30) {
      // potter off somewhere else
      crab.wait = 0;
      crab.to = Math.floor(Math.random() * last);
    }
  }

  draw(now: Date) {
    const { columns, frame } = this;
    this.cells = new Array(columns * ROWS).fill(undefined);
    const night = sunHeight(now) < -2;

    // the row of houses is as long as fits beside the tower and the harbor
    const houses = Math.max(
      1,
      Math.min(HOUSES.length, Math.floor((columns - TOWER - SIGN - 3) / HOUSE)),
    );
    const tower = houses * HOUSE;
    const harbor = tower + TOWER;

    this.sky(night, harbor);
    this.harbor(night, harbor);

    // a clear strip behind the tower, then the tower and its clock
    this.stamp(BROMO, tower, PAVEMENT - BROMO.length, "brown");
    const hour =
      (Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "America/New_York",
          hour: "numeric",
          hourCycle: "h23",
        }).format(now),
      ) *
        60 +
        now.getMinutes()) /
      60;
    // four strokes are enough for an hour hand, as each has two ends
    const hand = "|/-\\"[Math.round(((hour % 6) / 6) * 4) % 4];
    this.put(tower + 4, 4, hand, night ? "gold" : "line");

    for (let i = 0; i < houses; i++) this.house(i, night);

    for (let x = 0; x < columns; x++) {
      this.put(x, PAVEMENT, "=", "faint");
      // marble steps, down from each door
      const at = x % HOUSE;
      if (x < tower && at >= 4) this.put(x, PAVEMENT, "=", "line");
    }

    const crab = this.crab;
    const walking = crab.x !== Math.round(this.pointer ?? crab.to);
    const legs = walking && frame % 2 ? "\\\\(__)//" : "//(__)\\\\";
    const eyes = frame % 40 < 2 ? "--" : "oo";
    const claws = crab.cheer % 4 > 1 ? ["(/", "\\)"] : ["(\\", "/)"];
    this.stamp([`${claws[0]} ${eyes} ${claws[1]}`], crab.x, 13, "orange");
    this.put(crab.x + 3, 13, eyes[0], "line");
    this.put(crab.x + 4, 13, eyes[1], "line");
    this.stamp([legs], crab.x, 14, "blue");
  }

  private put(x: number, y: number, character: string, ink: Ink) {
    if (x < 0 || y < 0 || x >= this.columns || y >= ROWS) return;
    this.cells[y * this.columns + x] = { character, ink };
  }

  /** Draws lines of text. Only the space around the outside is see-through. */
  private stamp(art: string[], x: number, y: number, ink: Ink) {
    art.forEach((line, row) => {
      const from = line.length - line.trimStart().length;
      const to = line.trimEnd().length;
      for (let i = from; i < to; i++) this.put(x + i, y + row, line[i], ink);
    });
  }

  private sky(night: boolean, harbor: number) {
    const { columns, frame } = this;
    if (night) {
      for (let i = 0; i < columns; i += 5) {
        const twinkling = (frame + i * 7) % 60 < 6;
        this.put(
          i + ((i * 7) % 4),
          (i * 3) % 7,
          twinkling ? "*" : ".",
          "faint",
        );
      }
      this.stamp(MOON, harbor + SIGN - 3, 0, "gold");
    } else {
      this.stamp(SUN, harbor + SIGN - 3, 0, "gold");
      for (const [from, y] of [
        [0, 0],
        [34, 1],
      ]) {
        const x = (from + frame / 24) % (columns + 12);
        this.stamp(CLOUD, Math.floor(x) - 11, y, "faint");
      }
      // a gull, now and then
      const gull = (frame / 3) % (columns * 2.5);
      const wings = Math.floor(frame / 3) % 2 ? "v" : "^";
      this.put(columns - Math.floor(gull), 1, wings, "line");
    }
  }

  private harbor(night: boolean, from: number) {
    const { columns, frame } = this;
    const horizon = PAVEMENT - 3;
    const flicker = night && frame % 90 < 2;
    this.stamp(DOMINO, from + 1, horizon - DOMINO.length, "faint");
    this.stamp(
      DOMINO.slice(1, 3),
      from + 1,
      horizon - 5,
      flicker ? "faint" : "red",
    );

    for (let y = horizon; y < PAVEMENT; y++)
      for (let x = from; x < columns; x++) {
        const wave = Math.sin(x * 0.9 + y * 2.1 + frame / 7);
        this.put(x, y, wave > 0.35 ? "~" : wave > -0.4 ? "-" : " ", "blue");
      }
    const width = columns - from + TAXI[0].length;
    const x = columns - (Math.floor(frame / 5) % (width * 2));
    this.stamp(TAXI, x, PAVEMENT - 4, "line");
  }

  private house(index: number, night: boolean) {
    const { art, ink } = HOUSES[index];
    const left = index * HOUSE;
    const top = PAVEMENT - art.length;
    this.stamp(art, left, top, ink);
    art.forEach((line, row) => {
      for (const at of [1, 5]) {
        if (line.slice(at, at + 3) !== "[_]") continue;
        const lit = night && (index * 5 + row * 3 + at) % 4 !== 0;
        this.stamp(["[_]"], left + at, top + row, lit ? "gold" : "line");
        if (lit) this.put(left + at + 1, top + row, "#", "gold");
      }
      if (line.slice(5, 8) === ".-." || row > art.length - 3)
        this.stamp([line.slice(5, 8)], left + 5, top + row, "line");
    });
    // someone is always home at the second house
    if (index === 1) {
      const face = this.frame % 50 < 3 ? "-.-" : "^.^";
      this.stamp([face], left + 1, top + 4, "line");
    }
    // the steps start at the bottom of the door
    this.stamp(["==="], left + 5, PAVEMENT - 1, "line");
  }
}
