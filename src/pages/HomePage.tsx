import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShopListingsEnabled } from "../lib/shopListings";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { post, type Post } from "../lib/api";
import { fetchFeedBatch, findingUserId, type FeedTab } from "../lib/finding";
import { socialUser } from "../lib/social";
import type { NearbyArea } from "../lib/qa";
import { openRandomLive } from "../lib/liveSwipe";
import { useSession } from "../lib/session";
import { PostCard } from "../components/PostCard";
import { FeedAvatarRow } from "../components/FeedAvatarRow";
import { MoneyVideoPill } from "../components/MoneyVideoPill";
import { SingingContestPill } from "../components/SingingContestPill";
import { Loading, Notice, StoreBadges } from "../components/Common";
import { getFeedSource, setFeed, setFeedSource } from "../lib/feed";
import { FeedPhotoCard } from "../components/FeedPhotoCard";
import { PrelaunchBanner } from "../components/PrelaunchBanner";
import { NightBanner } from "../components/NightBanner";
import { ReferralOfferPopup } from "../components/ReferralOffer";
import { HelpFeedCard } from "../components/HelpFeedCard";
import { PaidAdCard, type FeedVideoAd } from "../components/PaidAdCard";
import { fetchHelpCampaigns, helpFeedSlots, type HelpCampaign } from "../lib/help";
import { tt, useT  } from "../lib/i18n";
import { FeaturePromoCard } from "../components/FeaturePromoCard";
import { FEATURES, type Feature } from "./FeaturesPage";
import { fetchFeatureVideos } from "../lib/featureVideos";
import { useContestOn } from "../lib/contests";
import { FEATURE_PROMO_EVERY, IDEA_KEY, markPromoShown, promoForCard, promoSequence, promoVideoKey } from "../lib/featurePromo";

/** A paid ad after every this many videos — the same as Android and iOS. */
const PAID_AD_EVERY = 20;
/** Where in each 20 the paid ad goes. The Bingg Bongg feature card took the 20th slot
 *  (Steve, 2026-11-07), and as both are every 20 the ad would never have shown again — so on the
 *  web the ad moved to the middle of each 20: after videos 10, 30, 50 … and features after 20, 40, 60 … */
const PAID_AD_OFFSET = 10;

export function HomePage() {
  const { t, lang } = useT();
  const { user } = useSession();
  const navigate = useNavigate();
  // The feed's Live button (Steve, 2026-11-12): straight into a random live, swipe for the next.
  // Leaving this page unmounts the feed, so its video is silent for the whole time.
  const [liveBusy, setLiveBusy] = useState(false);
  const openLive = () => {
    if (liveBusy) return;
    setLiveBusy(true);
    openRandomLive(navigate, user?.id ?? 0).catch(() => navigate("/live")).finally(() => setLiveBusy(false));
  };
  const location = useLocation();
  // Friends | Following | For You (Steve, 2026-11-16), For You by default. Kept for the visit, so
  // coming back from a video lands on the same feed.
  // Nearby (Steve, 2026-11-17) is the fourth; the directory's Nearby tile opens it with ?feed=nearby.
  const [tab, setTabState] = useState<FeedTab>(() => {
    const want = new URLSearchParams(window.location.search).get("feed");
    if (want === "nearby" || want === "friends" || want === "following" || want === "foryou") { setFeedSource(want); return want; }
    return getFeedSource();
  });
  const setTab = (next: FeedTab) => { setFeedSource(next); setTabState(next); };
  // The avatar row (Steve, 2026-11-20): every chip tap (the active one too) brings it back.
  const [avatarKey, setAvatarKey] = useState(0);
  useEffect(() => {
    const want = new URLSearchParams(location.search).get("feed");
    if ((want === "nearby" || want === "friends" || want === "following" || want === "foryou") && want !== tab) setTab(want);
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps
  // Nearby: on the dev server the Social mock's pretend member counts as signed in too.
  const meId = tab === "nearby" ? findingUserId(user?.id) ?? socialUser(user)?.id ?? null : findingUserId(user?.id);
  const [area, setArea] = useState<NearbyArea | null>(null);
  const needsSignIn = tab !== "foryou" && !meId;
  const [noFriends, setNoFriends] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const countRef = useRef(0);
  countRef.current = posts.length;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Help campaigns to sprinkle through the feed, and the interval the SERVER chose. Loaded once;
  // a failure here must never affect the feed, so help.ts swallows it and returns an empty list.
  const [help, setHelp] = useState<{ rows: HelpCampaign[]; everyMin: number; everyMax: number }>(
    { rows: [], everyMin: 20, everyMax: 30 },
  );

  const loadMore = useCallback(async () => {
    if (tab !== "foryou" && !meId) return; // guests see the sign-in card instead
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFeedBatch(tab, meId, countRef.current);
      setNoFriends(res.noFriends);
      setArea(res.area ?? null);
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = [...prev, ...res.posts.filter((p) => !seen.has(p.id))];
        setFeed(next); // the video page steps through this same order
        return next;
      });
    } catch (e) {
      setError((e as Error).message || tt("couldn_t_load_the_feed"));
    } finally {
      setLoading(false);
    }
    // The member's ID, not the object. The session replaces the object on every balance
    // refresh — the gift sheet does one after each gift — and this callback changing is what
    // the effect below treats as "start over": it wiped the feed and loaded 10 fresh random
    // posts, so the card just gifted vanished with the gift still on it (Steve, 2026-10-15:
    // "I don't see the gift and the video switches to another video right away").
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meId, tab]);

  useEffect(() => {
    setPosts([]);
    countRef.current = 0;
    setNoFriends(false);
    setArea(null);
    loadMore();
  }, [loadMore]);

  useEffect(() => { fetchHelpCampaigns(0, 10).then(setHelp); }, []);

  // Paid video ads for where this member is (Steve, 2026-10-31). Signed-in only: the endpoint
  // needs the member, as it does on the phones. A failure just means no ads, never no feed.
  const [ads, setAds] = useState<FeedVideoAd[]>([]);
  useEffect(() => {
    if (!user?.id) { setAds([]); return; }
    let live = true;
    post<FeedVideoAd[]>("fetchFeedVideoAds", { my_user_id: user.id, client: "web" })
      .then((r) => { if (live) setAds((r.data ?? []).filter((a) => a.video_path)); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [user?.id]);

  // Feature promo cards (Steve, 2026-11-07): the directory's tiles this member can see that have a
  // feature video, in the app's language. A failed or empty fetch means no cards — the feed is untouched.
  const [featureVideos, setFeatureVideos] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    fetchFeatureVideos(lang).then((v) => { if (live) setFeatureVideos(v); });
    return () => { live = false; };
  }, [lang]);
  const hasContest = useContestOn();
  const shopOn = useShopListingsEnabled();
  const promoFeatures = useMemo(() => {
    const byKey: Record<string, Feature> = {};
    for (const f of FEATURES.flatMap((sec) => sec.features)) {
      const vk = promoVideoKey(f);
      if ((hasContest || !f.contestOnly) && !f.singingOnly && !f.partnerOnly && !f.speedDatingOnly && featureVideos[vk] && !byKey[vk]) byKey[vk] = f;
    }
    return byKey;
  }, [featureVideos, hasContest]);
  const promoKeys = useMemo(() => Object.keys(promoFeatures).filter((k) => k !== IDEA_KEY).sort(), [promoFeatures]);
  const hasIdea = !!promoFeatures[IDEA_KEY];
  // Computed once per set of features, so a card never changes feature as more videos load.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const promoSeq = useMemo(() => promoSequence(promoKeys, 300), [promoKeys.join("|")]);

  // Indexes only, never a merged array: the video page steps through `posts` in exactly this
  // order, and splicing anything into it would desync which video "next" means.
  const slots = helpFeedSlots(posts.length, help.rows.length, help.everyMin, help.everyMax);

  return (
    <div className="page">
      {/* Stories row removed (Steve, 2026-11-17): "we don't need this one on main feed please remove
          it." Stories stay on their own page from the directory and the ring on profiles. */}
      {/* Steve, 2026-11-17: "Please center the buttons from side to side of the screen and go up a
          little bit more." Three columns: empty | the buttons | the store badges, so the buttons
          sit in the middle of the page whatever the badges take. */}
      {/* The Country Battle banner that opened the feed is gone (Steve, 2026-11-23: "Remove this from
          this main screen"); it stays in the sidebar, Go Live and the Information Center. */}
      <div className="feed-top-row">
        <span />
        <div className="feed-top-mid">
        <div className="feed-top-buttons">
        {/* Steve, 2026-11-17: "Set all the buttons together, make them uniform including the live" —
            Live first, then the three feeds, all the same black and gold button. */}
        <button type="button" className="feed-live-btn" onClick={openLive} disabled={liveBusy} aria-busy={liveBusy}>
          {t("live")}
        </button>
        {/* Steve, 2026-11-29: "Please put "Shop" next to the live button on main page." Bingg Bongg Shop (link
            listings) — shown only while its switch is on, so there is never a button to a closed shop. */}
        {shopOn && <button type="button" className="feed-live-btn" onClick={() => navigate("/bb-shop")}>Shop</button>}
        {/* The three feeds side by side (Steve, 2026-11-16), gold underline on the active one. */}
        <div className="fnd-feed-tabs" role="tablist">
          {(["nearby", "friends", "following", "foryou"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "active" : ""}
              onClick={() => { setAvatarKey((n) => n + 1); if (k !== tab) setTab(k); }}>
              {t(k === "nearby" ? "nb_nearby" : k === "friends" ? "fnd_friends" : k === "following" ? "fnd_following" : "fnd_for_you")}
            </button>
          ))}
        </div>
        </div>
        {/* "How to make money on Bingg Bongg" (Steve, 2026-11-26): right under the tabs, on every feed tab;
            hidden until the server says show. In the middle column, so on a phone it stays above the store badges. */}
        {/* Steve, 2026-11-26: "Move the how to make money on bingg bongg to the left of the screen and add the
            "Singing Contest" button right next to it on the right." */}
        <div className="money-pill-row">
          <MoneyVideoPill />
          <SingingContestPill />
        </div>
        </div>
        <div className="feed-top-badges"><StoreBadges compact /></div>
      </div>
      <FeedAvatarRow tab={tab} meId={findingUserId(user?.id) ?? socialUser(user)?.id ?? null} showKey={avatarKey} />
      {needsSignIn && (
        <div className="card pad" style={{ textAlign: "center", marginBottom: 14 }}>
          <p style={{ color: "var(--gold)", fontSize: 16, marginTop: 0 }}>{t("fnd_sign_in_to_see")}</p>
          <Link to="/login" state={{ from: location.pathname }} className="btn"
            style={{ background: "var(--gold-border)", color: "#000", borderColor: "var(--gold-border)" }}>{t("fnd_sign_in")}</Link>
        </div>
      )}
      {/* Nearby (Steve, 2026-11-17): from the location already on the profile — the browser is
          never asked for its location. */}
      {tab === "nearby" && !needsSignIn && area && area.level !== "none" && area.name && (
        <div className="nearby-line">📍 {t("nb_near", area.name)}</div>
      )}
      {tab === "nearby" && !needsSignIn && !loading && !error && area?.level === "none" && (
        <div className="card pad nearby-none">
          <p style={{ color: "var(--gold)", fontSize: 16, marginTop: 0 }}>{t("nb_add_city")}</p>
          <button type="button" className="btn gold" onClick={() => navigate("/settings/account#your-area")}>{t("nb_edit_profile")}</button>
        </div>
      )}
      {tab === "nearby" && !needsSignIn && !loading && !error && area && area.level !== "none" && posts.length === 0 && (
        <div className="card pad" style={{ textAlign: "center", marginBottom: 14 }}>
          <p style={{ color: "var(--gold)", fontSize: 16, marginTop: 0 }}>{t("nb_empty")}</p>
          <button type="button" className="btn gold" onClick={() => setTab("foryou")}>{t("fnd_for_you")}</button>
        </div>
      )}
      {!needsSignIn && !loading && posts.length === 0 && tab !== "foryou" && tab !== "nearby" && !error && (
        <div className="card pad" style={{ textAlign: "center", marginBottom: 14 }}>
          <p style={{ color: "var(--gold)", fontSize: 16, marginTop: 0 }}>{t(tab === "friends" && noFriends ? "fnd_no_friends" : "fnd_no_following")}</p>
          <Link to="/search" className="btn" style={{ background: "var(--gold-border)", color: "#000", borderColor: "var(--gold-border)" }}>{t("fnd_find_people")}</Link>
        </div>
      )}
      {error && <Notice error>{error}</Notice>}
      {/* Pre-Launch Special (Steve, 2026-11-10) — only while fetchPrelaunch says it is on. */}
      {/* Bingg Bongg Night (Steve, 2026-11-30) — only while the Community switch is on. */}
      <NightBanner />
      <PrelaunchBanner />
      {/* The $100 referral offer video, once per member (2026-11-11). For You only: never over a live room. */}
      <ReferralOfferPopup />
      {/* One member photo in the feed, the phones' fetchRandomFeedPhoto. Only members past the
          free storage allowance are eligible — that is the server's rule, not ours. */}
      <FeedPhotoCard />
      <div className="grid">
        {posts.map((p, i) => {
          const slot = slots.indexOf(i);
          // A Bingg Bongg feature card after every 20th video (i counts member videos only).
          const promoKey = i > 0 && i % FEATURE_PROMO_EVERY === 0 ? promoForCard(i / FEATURE_PROMO_EVERY, promoSeq, hasIdea) : null;
          const promo = promoKey ? promoFeatures[promoKey] : undefined;
          return (
            <Fragment key={p.id}>
              {/* One ad in every 20 videos, taking turns (Steve, 2026-11-05: "Once every 20 videos, we don't want to over whelm the members."). */}
              {user && ads.length > 0 && i >= PAID_AD_OFFSET && i % PAID_AD_EVERY === PAID_AD_OFFSET && (
                <PaidAdCard ad={ads[Math.floor(i / PAID_AD_EVERY) % ads.length]} userId={user.id} />
              )}
              {promo && promoKey && (
                <FeaturePromoCard feature={promo} video={featureVideos[promoKey]}
                  onSeen={() => markPromoShown(promoKey, promoKeys)} />
              )}
              {/* The feature card wins its slot over any other extra card. */}
              {!promo && slot !== -1 && help.rows[slot] && <HelpFeedCard campaign={help.rows[slot]} />}
              <PostCard post={p} />
            </Fragment>
          );
        })}
      </div>
      {loading ? <Loading /> : !needsSignIn && (posts.length > 0 || tab === "foryou") && !(tab === "nearby" && area?.level === "none") && (
        <div className="center" style={{ marginTop: 20 }}>
          <button className="btn" onClick={loadMore}>{t("show_more")}</button>
        </div>
      )}
    </div>
  );
}
