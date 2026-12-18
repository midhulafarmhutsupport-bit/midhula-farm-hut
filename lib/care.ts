import type { Product } from "./data";

// "About this fish": general care facts for each type of fish, plant or feed, shown on the product panel.
// These are typical values for the type, not a promise about one individual fish. The panel says so.
export type Care = { level: "Easy" | "Moderate" | "Experienced"; facts: [string, string][]; tips: string[]; kind: "fish" | "plant" | "food" };

type P = { level: Care["level"]; size: string; temper: string; temp: string; ph: string; tank: string; diet: string; life: string; with: string; avoid: string; tips: string[] };
const fish = (p: P): Care => ({
  kind: "fish", level: p.level, tips: p.tips,
  facts: [["Adult size", p.size], ["Nature", p.temper], ["Water temperature", p.temp], ["Water pH", p.ph], ["Tank size", p.tank], ["Food", p.diet], ["Life span", p.life], ["Good tank mates", p.with], ["Do not keep with", p.avoid]],
});

const GUPPY = fish({ level: "Easy", size: "3 to 6 cm (females are bigger)", temper: "Peaceful, lively", temp: "22 to 28 °C", ph: "6.8 to 7.8", tank: "20 litres or more for a small group", diet: "Flakes, micro pellets, moina, bloodworm", life: "2 to 3 years", with: "Platies, tetras, small danios, corydoras, shrimp (adults)", avoid: "Fin nippers like tiger barbs, big or aggressive fish", tips: ["Livebearer: it gives birth to live young. Keep 2 or 3 females with each male.", "Males show the best colours when the water is clean. Change 25% of the water every week.", "Fancy tails are heavy. Give a gentle filter flow."] });
const PLATY = fish({ level: "Easy", size: "5 to 7 cm", temper: "Peaceful", temp: "20 to 26 °C", ph: "7.0 to 8.2", tank: "40 litres or more", diet: "Flakes, small pellets, blanched vegetables", life: "3 to 4 years", with: "Guppies, swordtails, tetras, danios, mollies", avoid: "Aggressive cichlids, fin nippers", tips: ["Livebearer and a very hardy first fish.", "Likes slightly hard water and some plants to rest in."] });
const SWORD = fish({ level: "Easy", size: "10 to 14 cm (males grow the sword)", temper: "Peaceful, but males can chase each other", temp: "22 to 28 °C", ph: "7.0 to 8.4", tank: "80 litres or more", diet: "Flakes, pellets, bloodworm, vegetables", life: "3 to 5 years", with: "Platies, guppies, tetras, danios, gouramis", avoid: "Small shrimp, aggressive cichlids", tips: ["Keep one male with 2 or 3 females.", "Active swimmers and good jumpers. Use a tank lid."] });
const BETTA = fish({ level: "Easy", size: "6 to 7 cm (long fins)", temper: "Males fight other males. Keep one male alone", temp: "24 to 29 °C", ph: "6.5 to 7.5", tank: "10 litres or more, with a lid", diet: "Betta pellets, bloodworm, brine shrimp", life: "2 to 4 years", with: "Snails, shrimp (may be nibbled), calm bottom fish in a larger tank", avoid: "Other bettas, guppies and fin nippers", tips: ["Breathes air from the surface, so leave a gap under the lid and keep the air warm.", "Use a gentle filter. Strong flow tires long fins.", "A heater helps in cool weather."] });
const CICHLID = fish({ level: "Moderate", size: "8 to 20 cm, depending on the kind", temper: "Semi-aggressive, territorial when breeding", temp: "24 to 28 °C", ph: "6.5 to 7.8", tank: "100 litres or more, with hiding places", diet: "Pellets, frozen foods, some vegetables", life: "5 to 10 years", with: "Fish of a similar size and nature", avoid: "Small fish, shrimp and slow long-finned fish", tips: ["Give rocks or pots so each fish has a hiding place.", "They dig. Anchor plants well.", "Ask us the exact kind and adult size before you buy."] });
const ANGEL = fish({ level: "Moderate", size: "12 cm body, up to 25 cm tall with fins", temper: "Peaceful but may eat very small fish", temp: "24 to 28 °C", ph: "6.0 to 7.5", tank: "150 litres or more, a tall tank", diet: "Flakes, pellets, frozen bloodworm", life: "8 to 10 years", with: "Gouramis, platies, larger tetras, corydoras", avoid: "Neon tetras, guppies, fin nippers", tips: ["Needs a tall tank and soft, stable water."] });
const CONVICT = fish({ level: "Easy", size: "10 to 15 cm", temper: "Aggressive, very territorial when breeding", temp: "22 to 28 °C", ph: "6.5 to 8.0", tank: "100 litres or more for a pair", diet: "Pellets, frozen foods, vegetables", life: "8 to 10 years", with: "Other robust cichlids of similar size", avoid: "Small, calm or long-finned fish", tips: ["Breeds easily. A pair guards its cave fiercely."] });
const BIGCICHLID = fish({ level: "Experienced", size: "20 to 30 cm", temper: "Aggressive", temp: "22 to 28 °C", ph: "6.5 to 7.5", tank: "250 litres or more", diet: "Cichlid pellets, frozen foods, earthworms", life: "10 years or more", with: "Only large, robust fish", avoid: "Anything small. Keep it as a showpiece fish", tips: ["Grows large and messy. Needs a strong filter and weekly water changes."] });
const RAM = fish({ level: "Experienced", size: "5 to 7 cm", temper: "Peaceful", temp: "25 to 30 °C", ph: "5.5 to 7.0", tank: "60 litres or more, planted", diet: "Small pellets, frozen foods", life: "2 to 3 years", with: "Small peaceful fish like tetras and corydoras", avoid: "Large or boisterous fish", tips: ["Sensitive to dirty water and cold. Needs a heater and steady water."] });
const TETRA = fish({ level: "Easy", size: "3 to 4 cm", temper: "Peaceful schooling fish", temp: "22 to 27 °C", ph: "6.0 to 7.5", tank: "40 litres or more, school of 6 or more", diet: "Flakes, micro pellets, daphnia", life: "3 to 5 years", with: "Guppies, platies, rasboras, corydoras, shrimp", avoid: "Big or aggressive fish", tips: ["Keep at least 6 together so they feel safe and show colour.", "Looks best in a planted tank with dim light."] });
const DANIO = fish({ level: "Easy", size: "5 to 6 cm", temper: "Active, peaceful schooling fish", temp: "20 to 26 °C", ph: "6.5 to 7.5", tank: "40 litres or more, school of 6 or more", diet: "Flakes, micro pellets, bloodworm", life: "3 to 5 years", with: "Guppies, platies, tetras, barbs", avoid: "Slow, long-finned fish and big predators", tips: ["Fast swimmers that jump. Use a lid.", "Likes a long tank with open swimming space."] });
const BARB = fish({ level: "Easy", size: "5 to 10 cm", temper: "Active. Some kinds nip long fins", temp: "22 to 27 °C", ph: "6.0 to 7.5", tank: "80 litres or more, group of 6 or more", diet: "Flakes, pellets, bloodworm, vegetables", life: "4 to 6 years", with: "Danios, tetras, other fast fish", avoid: "Long-finned fish (bettas, angels, fancy guppies)", tips: ["A bigger group spreads out their nipping."] });
const HATCHET = fish({ level: "Moderate", size: "4 to 6 cm", temper: "Peaceful, shy", temp: "23 to 28 °C", ph: "5.5 to 7.0", tank: "60 litres or more, school of 6", diet: "Floating flakes, small insects", life: "3 to 5 years", with: "Tetras, rasboras, corydoras", avoid: "Boisterous fish", tips: ["Stays at the top and jumps. Keep the tank tightly covered."] });
const GOURAMI = fish({ level: "Easy", size: "5 to 12 cm, depending on the kind", temper: "Calm. Males can be territorial", temp: "22 to 28 °C", ph: "6.0 to 7.5", tank: "40 litres or more (100 litres for pearl gourami)", diet: "Flakes, small pellets, bloodworm", life: "4 to 6 years", with: "Tetras, rasboras, platies, corydoras", avoid: "Fin nippers and very active fish", tips: ["Breathes air from the surface. Leave a gap under the lid.", "Floating plants help them feel safe."] });
const KILLI = fish({ level: "Moderate", size: "4 to 7 cm", temper: "Males squabble. Keep one male with several females", temp: "22 to 26 °C", ph: "6.5 to 7.5", tank: "20 to 40 litres, with a tight lid", diet: "Small live and frozen foods, flakes", life: "1 to 3 years", with: "Small peaceful fish", avoid: "Large fish", tips: ["Excellent jumpers. Cover the tank fully."] });
const GOLD = fish({ level: "Easy", size: "12 to 20 cm for fancy kinds, 25 cm or more for common", temper: "Peaceful", temp: "18 to 24 °C (no heater needed)", ph: "7.0 to 8.0", tank: "75 litres for the first fish, +40 litres for each more", diet: "Sinking pellets, vegetables like peas and spinach", life: "10 to 15 years", with: "Other goldfish of the same type", avoid: "Tropical fish, and fast common goldfish with slow fancy ones", tips: ["Messy eaters. A strong filter and weekly water changes are a must.", "Fancy goldfish (oranda, ranchu, pearlscale, ryukin, black moor) swim slowly. Do not keep them with fast shubunkin or common goldfish."] });
const KOI = fish({ level: "Experienced", size: "60 to 90 cm when fully grown", temper: "Peaceful", temp: "15 to 25 °C is best", ph: "7.0 to 8.5", tank: "A pond of 5,000 litres or more, at least 1 metre deep", diet: "Koi pellets, in small portions", life: "25 years or more", with: "Other koi", avoid: "Keeping them in a small tank for long", tips: ["Small koi grow very fast. Plan a pond before you buy.", "Needs strong filtration and a net over the pond, as they can jump."] });
const SHRIMP = fish({ level: "Moderate", size: "2 to 4 cm", temper: "Peaceful", temp: "22 to 26 °C", ph: "6.5 to 7.5", tank: "10 litres or more, with moss and plants", diet: "Algae, biofilm, shrimp pellets, blanched vegetables", life: "1 to 2 years", with: "Snails and small peaceful fish like tetras", avoid: "Cichlids, goldfish, big fish and any copper medicine", tips: ["Add them slowly (drip acclimatise for an hour). Shrimp hate sudden changes.", "Use a tank that has been running for a few weeks. Moss gives them food and shelter."] });
const SHRIMP_SOFT = fish({ level: "Experienced", size: "2 to 3 cm", temper: "Peaceful", temp: "20 to 24 °C", ph: "5.8 to 6.8, soft water", tank: "20 litres or more, a mature tank", diet: "Biofilm, shrimp pellets, blanched vegetables", life: "1 to 2 years", with: "Other shrimp, snails", avoid: "Any fish, copper and sudden water changes", tips: ["Needs soft, very stable water. Best for people who already kept easy shrimp."] });
const AMANO = fish({ level: "Easy", size: "4 to 5 cm", temper: "Peaceful, a great algae eater", temp: "20 to 28 °C", ph: "6.5 to 7.5", tank: "20 litres or more, with a lid", diet: "Algae, leftover food, pellets", life: "2 to 3 years", with: "Small peaceful fish and other shrimp", avoid: "Cichlids and large fish", tips: ["Climbs out of open tanks. Keep a lid on."] });
const CRAY = fish({ level: "Moderate", size: "8 to 15 cm", temper: "Aggressive. Keep one per tank", temp: "20 to 26 °C", ph: "7.0 to 8.0", tank: "40 to 60 litres each, with caves", diet: "Sinking pellets, vegetables, small pieces of fish", life: "2 to 3 years", with: "Nothing small. Best alone", avoid: "Fish, shrimp and delicate plants", tips: ["An escape artist. Seal every gap in the lid.", "Give hides, since it hides while moulting and is soft then."] });

const plant = (light: string, where: string, tips: string[], level: Care["level"] = "Easy"): Care => ({ kind: "plant", level, tips, facts: [["Light", light], ["Where to plant", where], ["Water temperature", "22 to 28 °C"], ["Growth", level === "Easy" ? "Easy to grow" : "Needs good light and care"]] });
const PLANT = plant("Low to medium", "Background or midground", ["Trim old leaves. Add liquid fertiliser every week or two if growth slows.", "Rinse the plant and plant it gently. Some plants may come with a snail or two."]);

const FOOD_DRY = (nm: string): Care => ({ kind: "food", level: "Easy", facts: [["Type", nm], ["How often", "Once or twice a day"], ["How much", "What the fish finish in 2 minutes"], ["Storage", "Cool, dry place. Close the pack after use"]], tips: ["Uneaten food spoils the water. Feed small amounts."] });
const FOOD_LIVE: Care = { kind: "food", level: "Easy", facts: [["Type", "Live food (protein rich)"], ["How often", "2 or 3 times a week, as a treat"], ["How much", "A small pinch the fish finish quickly"], ["Storage", "Keep in clean water and use within a day or two"]], tips: ["Great for conditioning fish before breeding and for growing fry."] };

/** The care facts for a product, chosen by its name and type. */
export function careFor(p: Product): Care | null {
  const n = p.name.toLowerCase();
  switch (p.cat) {
    case "Guppy": return GUPPY;
    case "Platy": return PLATY;
    case "Swordtail": return SWORD;
    case "Cichlid":
      if (/bett?a|beeta/.test(n)) return BETTA;
      if (/angel/.test(n)) return ANGEL;
      if (/convict/.test(n)) return CONVICT;
      if (/green terror/.test(n)) return BIGCICHLID;
      if (/\bram\b/.test(n)) return RAM;
      return CICHLID;
    case "Barb":
      if (/tetra/.test(n)) return TETRA;
      if (/danio/.test(n)) return DANIO;
      if (/hatchet/.test(n)) return HATCHET;
      return BARB;
    case "Gourami": return /killi/.test(n) ? KILLI : GOURAMI;
    case "Goldfish": return GOLD;
    case "Koi": return KOI;
    case "Shrimp":
      if (/cray/.test(n)) return CRAY;
      if (/amano/.test(n)) return AMANO;
      if (/bee|crystal|tiger|galaxy/.test(n)) return SHRIMP_SOFT;
      return SHRIMP;
    case "Plant":
      if (/frogbit|water lettuce/.test(n)) return plant("Medium", "Floats on the surface", ["Keep the surface open and the water calm. Roots hang down and absorb waste.", "Spreads fast. Remove extra plants every week."]);
      if (/hornwort/.test(n)) return plant("Low to high", "Floating or planted", ["Very hardy and fast growing. It soaks up waste and shades the tank."]);
      if (/java fern|anubias/.test(n)) return plant("Low", "Tie or glue to wood or rock. Do not bury the thick stem", ["Do not bury the rhizome (thick stem) in the sand, or it will rot."]);
      if (/riccia|moss|monte carlo|baby tears|hairgrass/.test(n)) return plant("Medium to high", "Foreground or tied to rock", ["Carpet plants need good light and regular trimming. CO2 helps but is not always needed."], "Moderate");
      if (/rotala|alternanthera|tiger lotus/.test(n)) return plant("Medium to high", "Midground or background", ["Strong light brings out red colours. Trim stems to make them bushy."], "Moderate");
      return PLANT;
    case "Food":
      if (/moina/.test(n)) return FOOD_LIVE;
      if (/net/.test(n)) return null;
      return FOOD_DRY(/artemia/.test(n) ? "Dry flakes with artemia" : "Dry flakes");
    default: return null;
  }
}
