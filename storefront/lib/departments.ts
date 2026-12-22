/**
 * Store departments. Each product belongs to exactly one (set by the backend, src/lib/classify.ts),
 * so a department page lists only its own products. Ids must match the backend's categories table.
 */
export interface Department { name: string; href: string; id?: number; highlight?: boolean }

const dept = (slug: string) => `/?dept=${slug}`;

export const DEPARTMENTS: Department[] = [
  { name: "Christmas Gifts", href: "/#gifts", highlight: true },
  { name: "Home & Kitchen", href: dept("home-kitchen"), id: 1 },
  { name: "Pets", href: dept("pets"), id: 2 },
  { name: "Kids & Toys", href: dept("kids-toys"), id: 3 },
  { name: "Tech", href: dept("tech"), id: 4 },
  { name: "Jewellery", href: dept("jewellery"), id: 5 },
  { name: "Beauty", href: dept("beauty"), id: 6 },
  { name: "Fashion", href: dept("fashion"), id: 7 },
  { name: "Hobbies & More", href: dept("hobbies"), id: 8 },
  { name: "Vanity & Storage", href: dept("vanity-storage"), id: 9 },
  { name: "On-the-Go", href: dept("on-the-go"), id: 10 },
  { name: "Sleep & Spa", href: dept("sleep-spa"), id: 11 },
  { name: "Hair & Beauty", href: dept("hair-beauty"), id: 12 },
  { name: "Bags & Purses", href: dept("bags-purses"), id: 13 },
  { name: "Scarves & Wraps", href: dept("scarves-wraps"), id: 14 },
  { name: "Sunglasses & Cases", href: dept("sunglasses"), id: 15 },
  { name: "Dressing-Table Decor", href: dept("dressing-table-decor"), id: 16 },
  { name: "Gift Sets", href: dept("gift-sets"), id: 17 },
];

/** Departments shown in the header: the current 3-category theme. Older departments stay reachable by URL until archived. */
const NAV_IDS = [9, 12, 5, 13, 14, 15, 16, 17, 11, 10];
export const NAV_DEPARTMENTS: Department[] = NAV_IDS.map((id) => DEPARTMENTS.find((d) => d.id === id)!);

/** The department for a ?dept= slug, if any. */
export const departmentBySlug = (slug: string) => DEPARTMENTS.find((d) => d.id && d.href === dept(slug));
