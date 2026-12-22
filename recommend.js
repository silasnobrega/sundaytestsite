// Picks a system from the water source and what the visitor has noticed, and says why in plain words.
// Every claim here matches the "What's Removed" list. The sink test confirms the fit before anything is final.

export const SIGNS = {
  scale: "White scale or spots",
  taste: "Bad taste or smell",
  stains: "Rusty or orange stains",
};

export function recommend(source, signs = []) {
  if (source === "well" || signs.includes("stains")) return "whole";
  if (signs.includes("scale")) return signs.includes("taste") ? "whole" : "softener";
  return "carbon";
}

export function reasonFor(source, signs = []) {
  const has = (sign) => signs.includes(sign);
  const lines = [];
  if (source === "well") {
    lines.push("No utility treats a private well for you, so Whole Home covers the most: sediment, taste, smell and hardness.");
  } else if (!has("scale") && !has("stains")) {
    lines.push("City water is usually treated with chlorine. The carbon tank targets chlorine, taste and smell at every tap.");
  }
  if (has("stains")) lines.push("Rusty stains can mean iron or sediment. The sediment filter targets dirt, sand and rust, and our sink test checks your iron.");
  if (has("scale")) lines.push("White scale and spots usually mean hard water. The softener targets the minerals that cause them.");
  if (has("taste") && (has("scale") || has("stains")) && source !== "well") lines.push("The carbon tank targets taste and smell at every tap.");
  return lines;
}

const PARTS = {
  whole: ["sediment filter", "carbon tank", "softener"],
  carbon: ["carbon tank"],
  softener: ["softener"],
};
const PART_JOBS = {
  "sediment filter": "a sediment filter for dirt, sand and rust",
  "carbon tank": "a carbon tank for chlorine, taste and smell",
  softener: "a softener for hard water",
};

// How the visitor's own choice differs from our match, without pushing either way.
export function differenceFrom(chosen, match) {
  const adds = PARTS[chosen].filter((part) => !PARTS[match].includes(part)).map((part) => PART_JOBS[part]);
  const lacks = PARTS[match].filter((part) => !PARTS[chosen].includes(part)).map((part) => PART_JOBS[part]);
  const lines = [];
  if (adds.length) lines.push("Your choice adds " + adds.join(", plus ") + ".");
  if (lacks.length) lines.push("It doesn’t include " + lacks.join(", or ") + ".");
  return lines;
}
