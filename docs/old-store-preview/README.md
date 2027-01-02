# Eight-department store: private preview (2 Jan 2027)
Not live. Base commit `cf80008` (17 Dec 2026) plus `changes-from-cf80008.patch`.
`products.json`: the 320 vetted products with department id and title to use.
The patch sets noindex and a disallow-all robots.txt for the preview: undo both before any live deploy.
Before going live (needs the owner's approval): re-sync stock and prices, set statuses and departments in D1,
carry over later fixes (analytics, privacy, redirects, phone fixes), change the auto-import keywords.
