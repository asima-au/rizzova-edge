/** Closest department or gift guide for a removed product, guessed from the words in its old address. Never a search page. */
const RULES: Array<[RegExp, string]> = [
  [/\b(funko|figure|figures|collectible|bobblehead|bike|bicycle|mtb|stamps?|dies|scrapbooking)\b/, "/?dept=hobbies"],
  [/\b(pet|dog|cat|puppy|kitten|leash|collar|litter|aquarium|bird)\b/, "/?dept=pets"],
  [/\b(baby|infant|toddler|kids?|children|childrens|boys?|girls?|toy|toys|slime|fidget|plush|puzzle|blocks?|costume|cosplay|princess|tutu|halloween|doll)\b/, "/?dept=kids-toys"],
  [/\b(watch|watches|necklace|bracelet|ring|earrings?|jewel\w*|pendant|diamond)\b/, "/?dept=jewellery"],
  [/\b(makeup|cosmetic|skincare|facial|massage\w*|hair|beauty|nail|serum|brush|scalp|lash|perfume)\b/, "/?dept=beauty"],
  [/\b(dress|dresses|wallet|bag|scarf|shirt|hoodie|jacket|swim\w*|bikini|leggings?|shoes?|sandals?|socks?|hat|cap|clothes|clothing|fashion|belt|gloves?)\b/, "/?dept=fashion"],
  [/\b(kitchen|bottle|tumbler|mug|cup|cups|pillow|cushion|blanket|bedding|duvet|lamp|storage|organizer|organiser|bowl|spoons?|utensils?|bag|garbage|peeler|frame|decor|candle|towel|home|household|seat)\b/, "/?dept=home-kitchen"],
  [/\b(phone|charger|cable|usb|led|bluetooth|speaker|earbuds?|headphones?|camera|mouse|keyboard|laptop|tablet|gadget|tripod|selfie|wrist|mousepad|desktop)\b/, "/?dept=tech"],
  [/\b(stamps?|dies|scrapbooking|craft|diy|art|paint\w*|hobby|puzzle|garden|camping|fitness|gym|yoga|sports?|rope)\b/, "/?dept=hobbies"],
];

export function closestCategory(slug: string): string | null {
  const words = slug.toLowerCase().replace(/[^a-z]+/g, " ");
  for (const [re, href] of RULES) if (re.test(words)) return href;
  return "/";
}
