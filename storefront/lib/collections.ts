/**
 * Gift-guide collections for the Beauty & Vanity Accessories range. Products are chosen by rules on the backend
 * (src/routes/collections.ts), so new products join automatically.
 */
export interface GiftCollection { slug: string; name: string; emoji: string; blurb: string; seoTitle: string; seoDescription: string }

export const COLLECTIONS: GiftCollection[] = [
  {
    slug: "new-year-new-you", name: "New Year reset", emoji: "✨",
    blurb: "Clear the counter, sort the makeup bag and make bedtime feel good again. Organisers, hair care helpers and sleep and spa picks for a calmer 2027 routine.",
    seoTitle: "New Year Beauty Reset 2027 | Makeup Organisers & Self-Care | Rizzova",
    seoDescription: "Start 2027 organised: makeup organisers, jewellery boxes, satin pillowcases and self-care accessories. Free delivery across Australia in 2 to 3 weeks.",
  },
  {
    slug: "valentines-gifts", name: "Valentine's gifts", emoji: "💝",
    blurb: "Hearts, pearls and a little sparkle. Delivery takes 2 to 3 weeks, so order by 20 January for the best chance of having it by 14 February.",
    seoTitle: "Valentine's Day Gifts for Her Australia 2027 | Jewellery | Rizzova",
    seoDescription: "Valentine's Day jewellery gifts for her: heart necklaces, bracelets, pearl-look earrings and couple sets. Free delivery across Australia. Order in January.",
  },
  {
    slug: "gifts-for-her", name: "Gifts for her", emoji: "🎁",
    blurb: "Jewellery, soft scarves, vanity storage and sleep essentials for your partner, sister or best friend.",
    seoTitle: "Gifts for Her Australia | Jewellery, Scarves & Vanity Gifts | Rizzova",
    seoDescription: "Gift ideas for her: everyday jewellery, scarves, jewellery boxes, makeup bags and satin sleep sets. Free delivery across Australia in 2 to 3 weeks.",
  },
  {
    slug: "gifts-for-mum", name: "Gifts for mum", emoji: "💐",
    blurb: "Pretty pendants, soft wraps and small comforts for the end of her day.",
    seoTitle: "Gifts for Mum Australia | Jewellery, Scarves & Spa Gifts | Rizzova",
    seoDescription: "Thoughtful gifts for mum: pendant necklaces, soft scarves, jewellery boxes and spa accessories. Free delivery across Australia in 2 to 3 weeks.",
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

/** Guides from the earlier general-gifts shop, and where each one goes now. */
export const RETIRED_GUIDES: Record<string, string> = {
  "last-minute-gifts": "/gifts/gifts-for-her", "secret-santa-under-25": "/gifts/gifts-under-15", "stocking-stuffers": "/gifts/gifts-under-15",
  "gifts-for-teen-girls": "/?dept=jewellery", "winter-warmers": "/?dept=scarves-wraps", "teacher-gifts": "/gifts/gifts-under-15", "funny-gifts": "/gifts/gifts-under-15",
  "kids-and-teens": "/gift-finder", "gifts-for-dad": "/gift-finder", "gifts-for-men": "/gift-finder", "pet-lovers": "/gift-finder",
};

export const collectionBySlug = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);
