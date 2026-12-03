// Names and prices come from the Midhula Farm Hut WhatsApp catalogue. Items without a price show "Ask on WhatsApp".
// `art` describes how the illustration is drawn: t = body type, a = body colour, b = fin and tail colour, c = accent, p = pattern.
export const WHATSAPP = "918129120437";

export type Art = { t: string; a: string; b: string; c: string; p: string };
export type Product = { name: string; cat: string; price?: number; art: Art };
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const CATEGORIES = [
  { key: "Guppy", label: "Guppies", blurb: "Fancy tails and strains" },
  { key: "Platy", label: "Platies", blurb: "Hardy and colourful" },
  { key: "Swordtail", label: "Swordtails", blurb: "Active, long tails" },
  { key: "Cichlid", label: "Cichlids and more", blurb: "Bigger personalities" },
  { key: "Shrimp", label: "Shrimp and crayfish", blurb: "Tank cleaners and showpieces" },
  { key: "Plant", label: "Live plants", blurb: "Green up your tank" },
  { key: "Food", label: "Fish food", blurb: "Live and dry feed" },
];

const g = (name: string, a: string, b: string, c: string, p: string, price?: number): Product => ({ name, cat: "Guppy", price, art: { t: "guppy", a, b, c, p } });
const pl = (name: string, a: string, b: string, c: string, p: string, price?: number): Product => ({ name, cat: "Platy", price, art: { t: "platy", a, b, c, p } });
const sw = (name: string, a: string, b: string, c: string, p: string, price?: number): Product => ({ name, cat: "Swordtail", price, art: { t: "sword", a, b, c, p } });
const ci = (name: string, t: string, a: string, b: string, c: string, p: string, price?: number): Product => ({ name, cat: "Cichlid", price, art: { t, a, b, c, p } });
const sh = (name: string, a: string, c: string, t = "shrimp", price?: number): Product => ({ name, cat: "Shrimp", price, art: { t, a, b: a, c, p: "solid" } });
const pt = (name: string, a: string, c: string, p: string, price?: number): Product => ({ name, cat: "Plant", price, art: { t: "plant", a, b: a, c, p } });
const fd = (name: string, a: string, price?: number): Product => ({ name, cat: "Food", price, art: { t: "food", a, b: a, c: "#fff", p: "solid" } });

export const PRODUCTS: Product[] = [
  g("Red tuxedo", "#2a2f4a", "#e8341c", "#ff8a65", "tux"),
  g("AFR", "#f4e9e0", "#ff3b2f", "#ffd7c9", "solid"),
  g("Red grass", "#e9d7c8", "#e8643a", "#ffb48f", "speckle"),
  g("Blue grass", "#9fd3ff", "#2f7bff", "#bfe3ff", "speckle"),
  g("Full gold gullwing ribbon", "#f6d86b", "#ffc933", "#fff1b0", "solid"),
  g("Dark Knight red dragon", "#2b1a2e", "#d4182f", "#ff6b6b", "tux"),
  g("Metal black lace ribbon", "#23262e", "#3a3f4b", "#8e96a8", "speckle"),
  g("Metal black", "#1c1f26", "#2a2d36", "#6e7686", "solid"),
  g("Metal red", "#c43a2b", "#e44a36", "#ff9d8a", "solid"),
  g("Golden yellow tuxedo", "#3a2a1a", "#ffc233", "#ffe08a", "tux"),
  g("Yello tuxedo new", "#2f2a2a", "#ffd23f", "#fff0a6", "tux", 120),
  g("Koi tuxedo", "#f2eee6", "#ff6a2b", "#ffd0b0", "koi"),
  g("Japanese blue tail", "#cfd8e6", "#2f5dff", "#9fb5ff", "solid"),
  g("Galaxy blue tail guppy", "#243a73", "#3d63ff", "#a7c1ff", "speckle"),
  g("Padora blue mosic", "#2a3a8f", "#3f7bff", "#8fd0ff", "speckle", 120),
  g("Chilli mosic dumbo", "#e8d2c0", "#ff4a2a", "#ff9d7a", "speckle", 200),
  g("Red lace guppy", "#efe0d4", "#e8553a", "#ffb7a0", "speckle"),
  g("Pecoak blue", "#2a2f5a", "#2f86ff", "#7fe0ff", "speckle", 120),
  g("Purple berry dragon", "#3a1f5e", "#9a35d8", "#d79cff", "tux"),
  g("Violet king cobra", "#35205e", "#8f3bd0", "#e0a0ff", "speckle"),
  g("Albino silverado guppy", "#fbf1e6", "#ff5a3a", "#ffd2b8", "solid"),
  g("Polar blue", "#dce9ff", "#4a86ff", "#bcd2ff", "solid"),
  g("Snow White", "#f7f7f7", "#ffffff", "#d9e4ee", "solid"),
  g("HB White", "#f2f2f2", "#fafafa", "#cfd8e2", "solid"),
  g("Srilankan Snow White", "#f9f9f9", "#ffffff", "#c9d6e4", "solid", 250),
  g("Jet black", "#14151a", "#0c0d10", "#4a4e5a", "solid", 100),
  g("Mixed guppies", "#f0b24a", "#e8341c", "#4aa3ff", "speckle"),
  g("Galaxy multicolour platy", "#2c2f66", "#e04a8f", "#6fd0ff", "speckle", 500),
  pl("Pintail platy", "#ffb13b", "#ff6a1f", "#fff1b0", "tux"),
  pl("Calico platy", "#f4e6d6", "#ff5a2a", "#2a2a2a", "koi"),
  pl("Neon platy", "#3fb6ff", "#1f7bff", "#bff0ff", "solid"),
  pl("Midnight platy", "#15182b", "#1c2145", "#4a5aa0", "solid", 60),
  pl("Balloon platy", "#ff4a2a", "#ff6a3a", "#ffc2a8", "solid"),
  sw("Berlin koi swordtail", "#f1ebe2", "#ff5a2a", "#222", "koi"),
  sw("Sankekoi swordtail", "#f5efe6", "#ff4a24", "#222", "koi"),
  sw("Kohaku koi swordtail", "#f7f2ea", "#ff3b1f", "#ffd9c8", "koi"),
  sw("Green tuxedo swordtail", "#2d5a3a", "#27c06a", "#a6f0c4", "tux"),
  sw("Red tuxedo swordtail", "#c8321f", "#ff5a36", "#222", "tux"),
  sw("Pineapple short body", "#f4c443", "#ffb02e", "#fff0a8", "solid", 1000),
  sw("Layertail swordtail", "#ff7a2e", "#ff5a1f", "#ffd09a", "solid"),
  sw("Golden flamingo", "#ffa68a", "#ff7a5a", "#ffe0d2", "solid"),
  sw("See-through koi", "#f3ece4", "#ff6a3a", "#ffd2b8", "koi"),
  ci("Beeta", "betta", "#2f6bff", "#1f3fd6", "#8fb5ff", "solid"),
  ci("Red OHM", "betta", "#d4182f", "#b01022", "#ff7a7a", "solid"),
  ci("Angel", "angel", "#e9eef5", "#c9d4e2", "#222", "stripes"),
  ci("Green terror", "cichlid", "#5aa88a", "#2f8a8a", "#ffb02e", "stripes"),
  ci("Red jewel", "cichlid", "#c4301f", "#e84a30", "#ffd0a0", "speckle"),
  ci("Golden Ram cichlid", "cichlid", "#ffd23f", "#4aa3ff", "#fff3a0", "solid"),
  ci("Rainbow cichlid", "cichlid", "#ff9a3a", "#3a8bff", "#ffe08a", "stripes"),
  ci("Zebra convict", "cichlid", "#d9dde6", "#aab2c2", "#222", "stripes"),
  ci("Parrot green veiltail zebra", "danio", "#7ed957", "#4fb83a", "#d8ffb0", "stripes"),
  ci("Yellow veiltail zebra", "danio", "#ffd23f", "#f4b400", "#fff0a0", "stripes"),
  sh("Red rilli shrimp", "#e8321f", "#fff"),
  sh("Red sakura", "#e8321f", "#fff"),
  sh("Red cray fish", "#d4281c", "#ff8a6a", "cray"),
  sh("Pink cray fish", "#ff7a9a", "#ffc2d2", "cray"),
  sh("Valentine pink crayfish", "#ff6a9a", "#ffc2d6", "cray"),
  sh("Blue crayfish", "#2f6bff", "#9fc0ff", "cray"),
  pt("Java fern", "#2f8f4a", "#7fd68f", "fern", 150),
  pt("Amazon sword plant", "#3fa84a", "#a6e6a0", "sword", 40),
  pt("Hygrophila", "#4aa84a", "#a6e6a0", "fern"),
  pt("Foxtail", "#5ac060", "#b6f0b0", "fox"),
  pt("Valisneria", "#3f9f5a", "#9be6a8", "grass", 40),
  pt("Christmas moss", "#2f7a3a", "#7fc28a", "moss"),
  pt("Water cabbage", "#6fcf5a", "#c8f5a8", "lily"),
  pt("Poppy lily", "#5ac05a", "#ffd23f", "lily"),
  fd("Osi artemia flakes food", "#c8431f"),
  fd("Flakes food", "#e8923a", 100),
  fd("Moina", "#8a5a3a", 50),
  fd("Moina net", "#4aa3c8"),
];
