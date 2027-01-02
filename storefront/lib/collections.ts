/**
 * Gift-guide collections (Google Trends, Nov 2026). Products are chosen by rules on the backend
 * (src/routes/collections.ts), so new products join automatically.
 */
export interface GiftCollection { slug: string; name: string; emoji: string; blurb: string; seoTitle: string; seoDescription: string }

export const COLLECTIONS: GiftCollection[] = [
  {
    slug: "new-year-new-you", name: "New Year, new you", emoji: "🎆",
    blurb: "Start 2027 strong: a 2027 planner with habit tracker, drink bottles, resistance bands and self-care picks for your New Year resolutions.",
    seoTitle: "New Year Fitness & Self-Care Gifts Australia 2027 | Planners | Rizzova",
    seoDescription: "New Year essentials: 2027 planner and habit tracker, water bottles, resistance bands and grip socks. Free delivery Australia-wide.",
  },
  {
    slug: "gifts-for-her", name: "Gifts for her", emoji: "💝",
    blurb: "Pretty, cosy and genuinely useful: jewellery, sunset lamps, scarves and latte-lover treats for your partner, sister, best friend or mum.",
    seoTitle: "Gifts for Her Australia 2027 | Unique Gift Ideas for Women | Rizzova",
    seoDescription: "Unique gifts for her: jewellery, scarves, sunset lamps, milk frothers and cosy throws. Gift ideas for wife, girlfriend, sister or bestie, with free delivery Australia-wide.",
  },
  {
    slug: "gifts-for-dad", name: "Gifts for dad", emoji: "👔",
    blurb: "For the dad who says he wants nothing: cordless tyre inflators, watches, coffee gear, BBQ tools and camping lights he'll actually use.",
    seoTitle: "Gifts for Dad Australia 2027 | Gift Ideas He'll Use | Rizzova",
    seoDescription: "Practical gifts for dad: cordless tyre inflator, men's watches, espresso tampers, BBQ press, camping lanterns and more. Free tracked delivery across Australia.",
  },
  {
    slug: "gifts-for-mum", name: "Gifts for mum", emoji: "💐",
    blurb: "Jewellery, cosy scarves, lamps and little luxuries she will actually use.",
    seoTitle: "Gifts for Mum Australia 2027 | Gift Ideas She'll Love | Rizzova",
    seoDescription: "Gifts for mum: jewellery, cosy scarves, sunset lamps and candle care sets. Thoughtful gift ideas with free tracked delivery across Australia.",
  },
  {
    slug: "kids-and-teens", name: "Kids & teens", emoji: "🧸",
    blurb: "Toys, puzzles, building sets and plushies for every age.",
    seoTitle: "Gifts for Kids & Teens | Rizzova",
    seoDescription: "Best gifts for kids and teens: building sets, puzzles, plush toys and fidgets. Free tracked delivery to Australia.",
  },
  {
    slug: "funny-gifts", name: "Funny gifts", emoji: "😂",
    blurb: "Giant geese and gifts that always get a laugh.",
    seoTitle: "Funny Gifts | Rizzova Australia",
    seoDescription: "Funny gifts: giant plush geese, fidgets and novelty finds. Free delivery.",
  },
  {
    slug: "teacher-gifts", name: "Teacher gifts", emoji: "🍎",
    blurb: "End-of-year thank-yous: bottles, planners, mugs and desk treats under A$40.",
    seoTitle: "Teacher Gifts | Rizzova",
    seoDescription: "End-of-year teacher gifts under A$40: water bottles, planners, mugs, candles and desk accessories. Free tracked delivery.",
  },
  {
    slug: "gifts-for-men", name: "Gifts for men", emoji: "🧔",
    blurb: "Watches, wallets, gadgets and desk toys for dads, brothers and boyfriends who say they want nothing.",
    seoTitle: "Gifts for Men Australia 2027 | Rizzova",
    seoDescription: "Gifts for men: watches, slim wallets, sunglasses, model cars and EDC fidgets. Free tracked delivery across Australia.",
  },
  {
    slug: "gifts-for-teen-girls", name: "Gifts for teen girls", emoji: "💅",
    blurb: "Kawaii plush, claw clips, sunset lamps and jewellery she will actually love.",
    seoTitle: "Gifts for Teenage Girls Australia | Rizzova",
    seoDescription: "Trending gifts for teenage girls: kawaii plush, claw clips, sunset lamps, scarves and jewellery. Free tracked delivery.",
  },
  {
    slug: "pet-lovers", name: "Gifts for pet lovers", emoji: "🐾",
    blurb: "Cosy beds, clever toys and grooming favourites for cats, dogs and their humans.",
    seoTitle: "Gifts for Cat & Dog Lovers Australia | Rizzova",
    seoDescription: "Gifts for pet lovers: calming cat beds, interactive cat toys, grooming brushes and paw print kits. Free tracked delivery in Australia.",
  },
];

/** Guides that shared posts and pins link to. They keep working but are not listed on the home page. */
const LINKED_GUIDES: GiftCollection[] = [
  {
    slug: "valentines-gifts", name: "Valentine's gifts", emoji: "💝",
    blurb: "Hearts, pearls and a little sparkle. Delivery takes 2 to 3 weeks, so order by 20 January for the best chance of having it by 14 February.",
    seoTitle: "Valentine's Day Gifts for Her Australia 2027 | Jewellery | Rizzova",
    seoDescription: "Valentine's Day jewellery gifts for her: heart necklaces, bracelets, pearl-look earrings and couple sets. Free delivery across Australia. Order in January.",
  },
  {
    slug: "gifts-under-15", name: "Gifts under A$15", emoji: "🛍️",
    blurb: "Small treats that feel like more: earrings, hair claws, card wallets and handbag mirrors, all from under A$15.",
    seoTitle: "Gifts Under $15 Australia | Jewellery & Beauty Accessories | Rizzova",
    seoDescription: "Gifts for her under A$15: earring sets, hair claw clips, slim wallets and travel mirrors. Free delivery across Australia, no minimum spend.",
  },
  {
    slug: "travel-beauty", name: "Travel beauty", emoji: "✈️",
    blurb: "Hanging toiletry bags, clear pouches and packing cubes that keep your routine together away from home.",
    seoTitle: "Travel Makeup Bags & Toiletry Organisers Australia | Rizzova",
    seoDescription: "Hanging toiletry bags, quilted makeup bags, clear pouches and packing cubes for easier travel. Free delivery across Australia in 2 to 3 weeks.",
  },
];

export const ALL_GUIDES: GiftCollection[] = [...COLLECTIONS, ...LINKED_GUIDES];

/** Seasonal guides that were removed, and where each one goes now. */
export const RETIRED_GUIDES: Record<string, string> = {
  "last-minute-gifts": "/gift-finder", "secret-santa-under-25": "/gifts/gifts-under-15", "stocking-stuffers": "/gifts/gifts-under-15", "winter-warmers": "/gifts/gifts-for-her",
};

export const collectionBySlug = (slug: string) => ALL_GUIDES.find((c) => c.slug === slug);
