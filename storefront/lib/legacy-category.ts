/** Closest current department for a removed product, guessed from the words in its old address. Never a search page. */
const RULES: Array<[RegExp, string]> = [
  [/\b(travel|toiletry|toiletries|hanging|pouch|portable)\b/, "/?dept=on-the-go"],
  [/\b(scrunchies?|hair|clips?|claw|barrette|headband|comb|detangl\w*|bonnet|ponytail)\b/, "/?dept=hair-beauty"],
  [/\b(eye|sleep|satin|silk|pillowcase|loofah|scrubber|spa|bath|shower|massage\w*)\b/, "/?dept=sleep-spa"],
  [/\b(watch|watches|necklace|bracelet|ring|rings|earrings?|jewel\w*|pendant|anklet|chain|brooch|pin|pins)\b/, "/?dept=jewellery"],
  [/\b(makeup|cosmetic|organi[sz]er|storage|vanity|mirror|tray|drawer|box|brush|sponge|puff|tweezers?|beauty|nail|skincare|facial)\b/, "/?dept=vanity-storage"],
];

export function closestCategory(slug: string): string | null {
  const words = slug.toLowerCase().replace(/[^a-z]+/g, " ");
  for (const [re, href] of RULES) if (re.test(words)) return href;
  return "/";
}
