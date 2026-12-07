/**
 * Gift-guide collections (Google Trends, Nov 2026). Products are chosen by rules on the backend
 * (src/routes/collections.ts), so new products join automatically.
 */
export interface GiftCollection { slug: string; name: string; emoji: string; blurb: string; seoTitle: string; seoDescription: string }

export const COLLECTIONS: GiftCollection[] = [
  {
    slug: "last-minute-gifts", name: "Last-minute gifts (fast AU delivery)", emoji: "⚡",
    blurb: "Shipped from our Australian warehouse in 2–7 business days, so they still arrive before Christmas.",
    seoTitle: "Last-Minute Christmas Gifts, Fast Delivery Australia | Rizzova",
    seoDescription: "Last-minute Christmas gifts shipped from an Australian warehouse in 2–7 business days: karaoke machine, massagers, craft kits, dog-lover jewellery and more.",
  },
  {
    slug: "secret-santa-under-25", name: "Secret Santa under A$25", emoji: "🎁",
    blurb: "Crowd-pleasing gifts that stay inside the Secret Santa budget, with free tracked delivery.",
    seoTitle: "Secret Santa Gifts Under $25 | Free Delivery Australia",
    seoDescription: "Fun, useful Secret Santa and white elephant gifts under A$25. Top-rated picks with free tracked delivery to Australia and the US.",
  },
  {
    slug: "new-year-new-you", name: "New Year, new you", emoji: "🎆",
    blurb: "Start 2027 strong: scrunch and seamless gym leggings, a 2027 planner with habit tracker, drink bottles, massagers and self-care picks for your New Year resolutions.",
    seoTitle: "New Year Gym & Self-Care Gifts Australia 2027 | Leggings, Planners | Rizzova",
    seoDescription: "New Year essentials: scrunch and seamless gym leggings, 2027 planner and habit tracker, water bottles and massagers. Free delivery Australia-wide.",
  },
  {
    slug: "gifts-for-her", name: "Gifts for her", emoji: "💝",
    blurb: "Pretty, cosy and genuinely useful: jewellery, fluffy slippers, sunset lamps, massagers and latte-lover treats for your partner, sister, best friend or mum.",
    seoTitle: "Gifts for Her Australia 2026 | Unique Christmas Gift Ideas for Women | Rizzova",
    seoDescription: "Unique gifts for her: jewellery, fluffy slippers, sunset lamps, massagers, milk frothers and cosy throws. Christmas gift ideas for wife, girlfriend, sister or bestie, with free delivery Australia-wide.",
  },
  {
    slug: "gifts-for-dad", name: "Gifts for dad", emoji: "👔",
    blurb: "For the dad who says he wants nothing: cordless tyre inflators, turbo blowers, watches, coffee gear, BBQ tools and camping lights he'll actually use.",
    seoTitle: "Gifts for Dad Australia 2026 | Christmas Gift Ideas He'll Use | Rizzova",
    seoDescription: "Practical gifts for dad: cordless tyre inflator, turbo jet blower, men's watches, espresso tampers, BBQ press, camping lanterns and more. Free tracked delivery across Australia.",
  },
  {
    slug: "gifts-for-mum", name: "Gifts for mum", emoji: "💐",
    blurb: "Jewellery, cosy scarves, lamps and little luxuries she will actually use.",
    seoTitle: "Christmas Gifts for Mum Australia 2026 | Gift Ideas She'll Love | Rizzova",
    seoDescription: "Christmas gifts for mum: jewellery, cosy scarves, sunset lamps, massagers, tea sets and fluffy slippers. Thoughtful gift ideas with free tracked delivery across Australia.",
  },
  {
    slug: "kids-and-teens", name: "Kids & teens", emoji: "🧸",
    blurb: "Toys, puzzles, building sets and plushies for every age.",
    seoTitle: "Christmas Gifts for Kids & Teens | Rizzova",
    seoDescription: "Best Christmas gifts for kids and teens: building sets, puzzles, plush toys and fidgets. Free tracked delivery to Australia.",
  },
  {
    slug: "funny-gifts", name: "Funny gifts", emoji: "😂",
    blurb: "Squishies, giant geese and gifts that get a laugh on Christmas morning.",
    seoTitle: "Funny Christmas Gifts | Rizzova Australia",
    seoDescription: "Funny Christmas gifts and stocking stuffers: squishy toys, giant plush geese, fidgets and novelty finds. Free delivery.",
  },
  {
    slug: "teacher-gifts", name: "Teacher gifts", emoji: "🍎",
    blurb: "End-of-year thank-yous: bottles, planners, mugs and desk treats under A$40.",
    seoTitle: "Teacher Gifts for Christmas & End of Year | Rizzova",
    seoDescription: "End-of-year teacher gifts under A$40: water bottles, planners, mugs, candles and desk accessories. Free tracked delivery.",
  },
  {
    slug: "gifts-for-men", name: "Gifts for men", emoji: "🧔",
    blurb: "Watches, wallets, gadgets and desk toys for dads, brothers and boyfriends who say they want nothing.",
    seoTitle: "Christmas Gifts for Men Australia 2026 | Rizzova",
    seoDescription: "Christmas gifts for men: watches, slim wallets, earbuds, sunglasses, model cars and EDC fidgets. Free tracked delivery across Australia.",
  },
  {
    slug: "stocking-stuffers", name: "Stocking stuffers under A$15", emoji: "🧦",
    blurb: "Small, fun and useful fillers for every stocking, all under A$15.",
    seoTitle: "Stocking Stuffers Under $15 Australia | Rizzova",
    seoDescription: "Cheap stocking stuffers under A$15 for kids, teens and adults: fidgets, keychains, hair clips, lip balm and more. Free delivery in Australia.",
  },
  {
    slug: "gifts-for-teen-girls", name: "Gifts for teen girls", emoji: "💅",
    blurb: "Kawaii plush, claw clips, nail sets, sunset lamps and jewellery she will actually love.",
    seoTitle: "Christmas Gifts for Teenage Girls Australia | Rizzova",
    seoDescription: "Trending gifts for teenage girls: kawaii plush, claw clips, nail polish, sunset lamps, scarves and jewellery. Free tracked delivery.",
  },
  {
    slug: "pet-lovers", name: "Gifts for pet lovers", emoji: "🐾",
    blurb: "Cosy beds, clever toys and grooming favourites for cats, dogs and their humans.",
    seoTitle: "Gifts for Cat & Dog Lovers Australia | Rizzova",
    seoDescription: "Gifts for pet lovers: calming cat beds, interactive cat toys, grooming brushes and paw print kits. Free tracked delivery in Australia.",
  },
  {
    slug: "winter-warmers", name: "Cosy winter gifts", emoji: "❄️",
    blurb: "Beanies, scarves and soft blankets for cold-weather Christmases in the US and beyond.",
    seoTitle: "Cosy Winter Gifts – Beanies, Scarves & Blankets | Rizzova",
    seoDescription: "Warm winter gifts: knit beanies, cashmere-feel scarves, faux fur hats and soft throw blankets. Free tracked delivery to the US and Australia.",
  },
];

export const collectionBySlug = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);
