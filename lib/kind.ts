// One place that decides how a product behaves, from its category alone. Admins only pick the category.
export type Kind = "fish" | "plant" | "food" | "gear";
export const kindOf = (cat: string): Kind => (cat === "Plant" ? "plant" : cat === "Food" ? "food" : cat === "Accessory" ? "gear" : "fish");
/** Only fish may appear in the aquarium (single fish, whole aquarium, rail, tabs, mixes). */
export const isFish = (p: { cat: string }) => kindOf(p.cat) === "fish";
export const VIEW_LABEL: Record<Kind, string> = { fish: "See it swim", plant: "View Plant", food: "View Product", gear: "View Product" };
export const KIND_NAME: Record<Kind, string> = { fish: "Fish", plant: "Live plants", food: "Fish food", gear: "Aquarium accessories" };
