/** A smaller, WebP copy of a supplier photo (their image host resizes by suffix). Other hosts are returned unchanged. */
export function sized(src: string, px: 220 | 480 | 960): string {
  return /^https:\/\/ae\d+\.alicdn\.com\/kf\/[^?]+\.(?:jpe?g|png)$/i.test(src) ? `${src}_${px}x${px}q75.jpg_.webp` : src;
}
