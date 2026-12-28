/**
 * Curated gift sets built from products already in the store. Each set is added to the cart as one bundle,
 * so the existing bundle pricing applies (3 items = 10% off, 4 items = 15% off, enforced by the Worker at checkout).
 * Slugs are product slugs; a set quietly drops any item that is out of stock or archived.
 */
export interface GiftSet {
  id: string; name: string; blurb: string; slugs: string[];
  /** Slug -> option value to put in the set (e.g. "Pink") instead of the default variant. */
  options?: Record<string, string>;
  /** Slug -> index of the product photo to show, when the first photo is another colour. */
  photos?: Record<string, number>;
  /** Gift guide that also shows this set. */
  guide?: string;
}

export const GIFT_SETS: GiftSet[] = [
  {
    id: "valentine",
    name: "The Valentine Set",
    blurb: "A gold-tone heart bracelet, a pink sakura necklace and pink crystal earrings. Order by 20 January for the best chance of arrival by 14 February.",
    slugs: [
      "316l-stainless-steel-heart-bracelet-for-women-fashion-heart-pendant-chain-bracel-1005008660428186",
      "new-cute-romantic-pink-sakura-pendant-stainless-steel-necklaces-for-women-korean-1005005188062342",
      "light-luxury-imitation-pearl-earrings-women-fashion-zircon-crystal-earrings-snow-1005007189619348",
    ],
    options: {
      "316l-stainless-steel-heart-bracelet-for-women-fashion-heart-pendant-chain-bracel-1005008660428186": "B1079-G",
      "light-luxury-imitation-pearl-earrings-women-fashion-zircon-crystal-earrings-snow-1005007189619348": "Pink",
    },
    photos: { "light-luxury-imitation-pearl-earrings-women-fashion-zircon-crystal-earrings-snow-1005007189619348": 3 },
    guide: "valentines-gifts",
  },
  {
    id: "hair-day",
    name: "The Hair Day Set",
    blurb: "Scrunchies, claw clips, polka-dot clips and a heatless curling headband. Everything for a good hair day.",
    slugs: [
      "19pcs-thin-scrunchies-hair-ties-for-women-multi-color-for-blondes-brunettes-redh-1005011625271546",
      "4pcs-elegant-large-hair-claw-clips-for-women-chic-wavy-design-with-color-accents-1005009367616433",
      "heatless-curling-rod-headband-no-heat-silk-curls-ribbon-hair-rollers-sleeping-so-1005007371348760",
      "black-white-polka-dot-acrylic-hair-clips-minimalist-secure-hold-suitable-for-dai-1005012306537437",
    ],
  },
  {
    id: "sleep-spa",
    name: "The Sleep & Spa Set",
    blurb: "A satin pillowcase pair, satin sleep cap, eye mask and a stainless-steel face roller for a slow night in.",
    slugs: [
      "2pcs-satin-pillowcase-for-skin-and-hair-satin-pillow-cases-set-of-2-soft-breatha-1005008852893229",
      "women-satin-solid-sleeping-hat-night-sleep-cap-hair-care-bonnet-nightcap-for-wom-1005005267300002",
      "sleeping-eye-mask-cover-eyeshade-blindfold-travel-relax-sleep-eye-mask-at-first-CJ-2049333382333202433",
      "13pcs-ice-face-roller-stainless-steel-gua-sha-board-set-facial-massager-face-mas-1005009033522181",
    ],
  },
  {
    id: "vanity",
    name: "The Vanity Set",
    blurb: "A white drawer organiser, 3-drawer jewellery box, travel mirror and precision tweezers for a tidy dressing table.",
    slugs: [
      "new-1pc-white-drawer-makeup-storage-box-plastic-organizer-for-cosmetics-skin-car-1005012111960134",
      "3-drawer-dustproof-anti-oxidation-large-capacity-jewelry-storage-box-for-earring-1005012750518855",
      "travel-handheld-selfie-mirror-ins-portable-round-reflection-convex-mirrors-for-p-1005011836139019",
      "premium-round-head-tweezers-for-eyebrow-facial-hair-removal-seamless-clips-short-1005010264576056",
    ],
  },
  {
    id: "travel-beauty",
    name: "The Travel Beauty Set",
    blurb: "A floral cosmetic pouch, mini mirror, eyelash curler and eye mask. Pack once, glam anywhere.",
    slugs: [
      "wholesale-vintage-women-floral-print-cosmetic-pouch-handbag-travel-orgainzer-mak-1005008834632555",
      "75cm95cm-mini-round-mirror-travel-selfie-mirrors-portable-convex-wide-angle-sphe-1005011868056214",
      "portable-eyelash-curler-with-15-silicone-pads-and-stainless-steel-eyelash-curler-1005007550182483",
      "sleeping-eye-mask-cover-eyeshade-blindfold-travel-relax-sleep-eye-mask-at-first-CJ-2049333382333202433",
    ],
  },
];
