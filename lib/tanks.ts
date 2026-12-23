// Aquarium backgrounds. To add one: drop an image in public/tanks/ and add a line here.
// The first entry is the default. Visitors can switch with the "Change tank" button (remembered on their device).
export type TankBg = { id: string; name: string; src: string };
export const TANKS: TankBg[] = [
  { id: "farm-green", name: "Green planted tank", src: "/tanks/farm-green.jpg" },
  { id: "day-planted", name: "Planted day tank", src: "/tanks/day-planted.jpg" },
  { id: "night-planted", name: "Night tank", src: "/tanks/night-planted.jpg" },
];

/** Settings store either an uploaded file name or "builtin:<id>". This turns the built-in form into its picture path. */
export const builtinSrc = (v: string | null | undefined) => { const m = /^builtin:([a-z0-9-]+)$/.exec(v ?? ""); return m ? TANKS.find((t) => t.id === m[1])?.src ?? null : null; };
