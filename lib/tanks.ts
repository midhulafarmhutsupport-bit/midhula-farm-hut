// Aquarium backgrounds. To add one: drop an image in public/tanks/ and add a line here.
// The first entry is the default. Visitors can switch with the "Change tank" button (remembered on their device).
export type TankBg = { id: string; name: string; src: string };
export const TANKS: TankBg[] = [
  { id: "farm-green", name: "Green planted tank", src: "/tanks/farm-green.jpg" },
  { id: "day-planted", name: "Planted day tank", src: "/tanks/day-planted.jpg" },
  { id: "night-planted", name: "Night tank", src: "/tanks/night-planted.jpg" },
];
