// The sign-up wall (Steve, 2026-11-17: "If they install and don't signup they are not allowed to go
// in the app."). Everything on the website is behind it EXCEPT the pages below, which must open for
// anyone: Google and Bing index them, Meta's ad review crawls what an ad lands on, and the App Store
// and Google Play need the Terms, Privacy, Contact and Delete-account addresses to work signed out.
//
// Add a page here only if strangers have to see it without an account. The feed, live rooms,
// games, battles, profiles and everything a member does stay behind the wall.

const EXACT = new Set<string>([
  // The ads' landing page (LandingSwitch in App.tsx). Meta reviews it.
  "/ph",
  // Agency Partner Program (2026-11-28): the page the agency outreach email links to.
  "/agencies",
  // Sell Ads in Your Town (2026-11-29): the phones open it in their own web view, signed out.
  "/sell-ads",
  "/ad-agent",
  "/bb-shop",
  // What Bingg Bongg is: the feature directory the build-time SEO page is made from, the
  // 60-second feature videos, and the explainer. All three are in sitemap.xml.
  "/features",
  "/feature-videos",
  "/welcome",
  "/settings/app-features",
  // Gold Digger's board (2026-11-17): the leaders and Hall of Fame are for everyone to see; finding
  // gold needs an account, and the page says so.
  "/gold-digger",
  // Bingg Bongg Puzzle (2026-11-28): a shared "I found #742!" link lands here; catching needs an account.
  "/puzzle",
  "/settings/about",
  "/settings/faq",
  // Legal and store-required pages.
  "/settings/terms",
  "/settings/privacy",
  "/settings/contact",
  "/settings/safety",
  "/safety",
  "/settings/delete-account",
]);

const PREFIXES = [
  // Bingg Bongg Shop (2026-11-29): one product's page, so a shared item link opens for anyone.
  "/bb-shop/item/",
  // A member's invite link: who invited you, their video, their code (prefilled on the wall).
  "/invite/",
  // The public share pages of a member's Bingg Bongg Song and Bingg Bongg Video Ad.
  "/song/",
  "/ad/",
  // Sell Ads in Your Town (2026-11-29): the business owner's page — watch the ad Bingg Bongg made, then sign up and run it.
  "/business-ad/",
];

function clean(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

/** True for a page anyone may open without an account. */
export function isPublicPath(pathname: string): boolean {
  const p = clean(pathname);
  // DEV ONLY: the Virtual Country Battles demos (?vcbdemo=, 2026-11-24) open signed out. Never in a production build.
  if (import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("vcbdemo")) return true;
  // DEV ONLY: the star show demo (?ssdemo=, 2026-11-25) opens signed out. Never in a production build.
  if (import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("ssdemo")) return true;
  // DEV ONLY: the Speed Dating demo (?sddemo=, 2026-11-28) opens signed out. Never in a production build.
  if (import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("sddemo")) return true;
  // DEV ONLY: the "How to make money" pill demo (?mmdemo=en|fil|id, 2026-11-26) opens signed out. Never in a production build.
  if (import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("mmdemo")) return true;
  // DEV ONLY: the Singing Contest demo (?scdemo=1|upcoming|processing|rec, 2026-11-26) opens signed out, for the
  // whole tab (it is carried in sessionStorage). Never in a production build.
  if (import.meta.env.DEV && typeof window !== "undefined") {
    try {
      const v = new URLSearchParams(window.location.search).get("scdemo");
      if (v !== null) sessionStorage.setItem("scdemo", v || "1");
      if (sessionStorage.getItem("scdemo")) return true;
    } catch { /* no storage */ }
  }
  // Dev-only: the Badges page (Bingg + Bongg on every box) without signing in, for screenshots.
  if (import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("mbdemo")) return true;
  // DEV ONLY: ?lbdemo=1 (the red Live button, 2026-11-24) — the chips and the battles it steps through, signed out,
  // for the whole tab (the battle screens it opens have no ?lbdemo). Never in a production build.
  if (import.meta.env.DEV && typeof window !== "undefined") {
    try {
      if (new URLSearchParams(window.location.search).has("lbdemo")) sessionStorage.setItem("lbdemo", "1");
      if (sessionStorage.getItem("lbdemo") === "1") return true;
    } catch { /* no storage */ }
  }
  return EXACT.has(p) || PREFIXES.some((x) => p.startsWith(x));
}

/** A signed-in member who still has to verify their email sees "Check your email" everywhere
 *  except these: the rules they agreed to, how to reach us, and how to delete the account. */
const VERIFY_EXEMPT = new Set<string>([
  "/settings/terms",
  "/settings/privacy",
  "/settings/contact",
  "/settings/safety",
  "/safety",
  "/settings/delete-account",
]);

export function isVerifyExempt(pathname: string): boolean {
  return VERIFY_EXEMPT.has(clean(pathname));
}
