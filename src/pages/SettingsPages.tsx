// Settings on the web — one page per row of the phones' Settings screen. The ones wired to
// real endpoints work today; the rest are "coming soon" placeholders so every link exists
// (Steve, 2026-09-24: "add them anyway and work it out one at a time").
import { BEA_LANGUAGES, BeaCard, BeaRepeatButton, beaLanguage, setBeaLanguage, useBea } from "../components/Bea";
import { useContestOn } from "../lib/contests";
import { usePodcastEnabled } from "../lib/podcast";
import { useSingingContestEnabled } from "../lib/singingContest";
import { partnerEntryVisible, useMyPartnership } from "../lib/partnership";
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_BASE, currentAuthHeaders, displayName, mediaUrl, post, type UserSummary } from "../lib/api";
import { useSession } from "../lib/session";
import { Avatar, Loading, Notice, UserRow } from "../components/Common";
import { useToast, showGoldAlert } from "../components/GoldToast";
import { SideLinkItem, SiteFooter, sidebarSections, type SideLink } from "../components/Sidebar";
import { FEATURES, featureHref } from "./FeaturesPage";
import { fetchMyVirtualBattles, fetchVirtualGiftRecord, sendVirtualThankYou, type VirtualBattleData, type VirtualGiftRecord } from "../lib/battles";
import { VirtualGiftRecordOverlay, personName } from "../components/BattleEngines";
import { GoldSelect } from "../components/GoldSelect";
import { currentLang, tt, useT, type StringKey  } from "../lib/i18n";
import { PageTitle } from "../components/PageTitle";
import { IDEA_SUPPORT_REASON } from "../lib/ideas";
import { CountryBattleReminderToggle } from "../components/CountryBattleBits";
import { InviteLinkCard } from "../components/InviteLinkCard";
import { useSpeedDatingEnabled } from "../lib/speedDating";
import { MemberCountBox } from "../components/MemberCountBox";
import { fetchDmSettings, setDmBlock, setDmOpen, type DmSettings } from "../lib/dm";
import { fetchFeatureVideos, featureVideoSources } from "../lib/featureVideos";
import { FeatureVideoPlayer, type PlayerItem } from "../components/FeatureVideoPlayer";
import { translate } from "../lib/i18n";

const SITE = "https://www.binggbongg.com";


function Page({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="page" style={wide ? undefined : { maxWidth: 720 }}>
      <PageTitle>{title}</PageTitle>
      {children}
    </div>
  );
}

function NeedLogin() {
  const { t, tn } = useT();
  return <div className="page"><Notice>{tn("sign_in_to_open_this_page", <Link to="/login">{t("sign_in")}</Link>)}</Notice></div>;
}

// Settings in five boxes (Steve, 2026-11-17): "First box will be all the Toggle switches. Second
// box will be all the settings. Third box will be all the Features. 4Th box will be for General.
// 5th box will be for Log Out and Delete Account. All these features will be in the Feature
// Section. And every other feature we have and will create in the future." Every row still comes
// from sidebarSections (so the desktop sidebar and this page never drift); the lists below only
// say which box a route goes in. A link no list names lands in Features, so a new sidebar link is
// never lost, and every Bingg Bongg Features tile follows it, read from FEATURES.
const BOX_SETTINGS = ["/settings/account", "/settings/reminders", "/settings/screen-time", "/settings/family-pairing",
  "/settings/restricted-mode", "/settings/messages", "/settings/blocked", "/settings/filter-keywords", "/settings/moderators",
  "/settings/language", "/settings/vault", "/settings/verification", "/subscriptions", "/settings/simulcast", "/settings/virtual-look"];
// The Bingg Bongg button's menu on the phones, first: Upload Videos, Upload Photos, Start a
// Podcast, Text Post, Photo Slideshow, Bingg Bongg Song.
const BOX_FEATURES_FIRST = ["/upload", "/upload-photos", "/podcasts/start", "/text-post", "/slideshow", "/bingg-bongg-song"];
const BOX_GENERAL = ["/settings/support", "/settings/terms", "/settings/privacy", "/settings/contact", "/settings/about",
  "/settings/safety", "/settings/app-features", "/settings/faq"];
const BOX_LAST = ["#signout", "/settings/delete-account"];

function SettingsBox({ title, id, children }: { title?: string; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className="card settings-box" style={{ marginBottom: 12, overflow: "hidden" }}>
      {title && <div style={{ padding: "10px 14px" }}><b style={{ color: "var(--gold)" }}>{title}</b></div>}
      {children}
    </div>
  );
}

/** Every feature A→Z with its explanation and video (Steve, 2026-11-30: on the Bingg Bongg Information page, under the
 *  member count and the three boxes — "and remove the feature section from settings"). Was Settings > Features. */
export function FeaturesBox() {
  const { t } = useT();
  const { user, isLoggedIn, signOut } = useSession();
  const contestOn = useContestOn();
  const podcastOn = usePodcastEnabled();
  const singingOn = useSingingContestEnabled(user?.id);
  const partnerOn = partnerEntryVisible(useMyPartnership(user?.id));
  const speedDatingOn = useSpeedDatingEnabled();
  const all = sidebarSections(user?.id ?? null, contestOn, podcastOn).flatMap((sec) => sec.links)
    .filter((l) => !l.needsLogin || isLoggedIn);
  const byRoute = new Map(all.map((l) => [l.to, l]));
  const pick = (routes: string[]) => routes.map((r) => byRoute.get(r)).filter((l): l is SideLink => !!l);
  const placed = new Set([...BOX_SETTINGS, ...BOX_GENERAL, ...BOX_LAST]);
  const first = pick(BOX_FEATURES_FIRST);
  BOX_FEATURES_FIRST.forEach((r) => placed.add(r));
  // The same page, or the same name, twice is one row (Daily Horoscope is in two sidebar lists).
  const seen = new Set<string>([...BOX_SETTINGS, ...BOX_GENERAL, ...BOX_LAST]);
  const names = new Set<string>();
  const fresh = (to: string, label: string) => {
    const key = to.split("?")[0];
    if (seen.has(key) || names.has(t(label as StringKey))) return false;
    seen.add(key); names.add(t(label as StringKey));
    return true;
  };
  const features = [...first, ...all.filter((l) => !placed.has(l.to) && !l.external)].filter((l) => fresh(l.to, l.label));
  const tiles: SideLink[] = [];
  FEATURES.flatMap((sec) => sec.features)
    .filter((f) => (!f.contestOnly || contestOn) && (!f.podcastOnly || podcastOn) && (!f.singingOnly || singingOn) && (!f.partnerOnly || partnerOn) && (!f.speedDatingOnly || speedDatingOn))
    .forEach((f) => {
      const href = featureHref(f, user?.id ?? null);
      // Steve, 2026-11-29: "We should have well over a 100 features by now" — every tile is its own feature, even
      // when several open the same page (the battle modes, the games); only the same NAME twice is one row.
      const name = t((f.labelKey ?? f.nameKey) as StringKey);
      if (!href || names.has(name)) return;
      names.add(name);
      tiles.push({ to: href, label: f.labelKey ?? f.nameKey, icon: f.icon === "bingo_card" ? "🎱" : f.icon === "gold_nugget" ? "⛏️" : f.icon });
    });
  // Steve, 2026-11-28: "Please make all these features in alphabetical order." A→Z by the label as shown, in the
  // member's language (locale-aware, case- and accent-insensitive; a leading emoji or symbol is ignored).
  const collator = new Intl.Collator(currentLang(), { sensitivity: "base", numeric: true });
  const sortKey = (l: SideLink) => t(l.label as StringKey).replace(/^[^\p{L}\p{N}]+/u, "");
  // Steve, 2026-11-29: "clean up this page [the Bingg Bongg popup], whatever features and video there is here i
  // want them on the next page" — the popup's three links that were not Features rows yet come here too.
  const extras = ([
    { to: "/ads-for-referrals?video=en", label: "ic_million", icon: "💰" },
    { to: `/country-battle?country=${encodeURIComponent("Philippines vs Indonesia")}&watch=1`, label: "ic_id_vs_ph", icon: "🇮🇩" },
    { to: "/one-video", label: "ic_one_video", icon: "🎬" },
  ] as SideLink[]).filter((l) => !names.has(t(l.label as StringKey)));
  const featuresAZ = [...features, ...tiles, ...extras].sort((a, b) => collator.compare(sortKey(a), sortKey(b)));
  // Steve, 2026-11-29: "Feature on the left and add the video for that feature on the right." Each row's
  // video is its directory tile's (same key on the phones): by the tile's exact link, then its name, then its page.
  const vkByHref = new Map<string, string>();
  const vkByBase = new Map<string, string>();
  const vkByLabel = new Map<string, string>();
  FEATURES.flatMap((sec) => sec.features).forEach((f) => {
    const vk = f.videoKey ?? f.nameKey;
    const href = featureHref(f, user?.id ?? null);
    if (href && !vkByHref.has(href)) vkByHref.set(href, vk);
    if (href && !vkByBase.has(href.split("?")[0])) vkByBase.set(href.split("?")[0], vk);
    vkByLabel.set(f.labelKey ?? f.nameKey, vk);
  });
  const EXTRA_VK: Record<string, string> = { ic_million: "fname_referral_program", ic_id_vs_ph: "fname_country_vs_country",
    ic_one_video: "all_features_video", acb_tab: "fname_country_board", cb_title: "fname_country_board", acb_filter_vs: "fname_country_vs_country", cb2_board: "fname_bragging_rights_board",
    everything_bingg_bongg_does: "fname_feature_videos_page",
    // Signed-in rows (Steve, 2026-11-29: "Please add a video for every feature we have available.")
    messages: "fname_direct_messages", notifications: "fname_notifications_kept", ed_title: "fname_video_editor", photos: "fname_photos",
    my_photos: "fname_photos", photo_styles: "fname_photo_styles", go_live: "fname_go_live", pod_start_short: "fname_bingg_bongg_podcast",
    my_show: "fname_your_own_live_show", gig_my_gigs: "fname_video_ad_gig", lucky_numbers: "fname_lucky_numbers_and_horoscope",
    lucky_numbers_horoscope: "fname_lucky_numbers_and_horoscope", sr_my_reminders: "fname_remind_me", who_supported_me: "fname_who_supported_me",
    cm_subscriptions: "fname_subscriptions", cm_my_series: "fname_video_series", cm_scheduled_posts: "fname_scheduled_posts",
    share_profile: "fname_share_profile", my_qr_code: "fname_my_qr_code", wallet: "fname_getting_paid_out", referrals: "fname_referral_program",
    find_a_battle: "fname_find_a_battle", my_virtual_battles: "fname_virtual_battles", advertise: "fname_advertise_your_video",
    ads_you_can_print: "fname_printable_flyers", bingg_bongg_business: "fname_business_pages", bingg_bongg_shop: "fname_bingg_bongg_shop",
    to_do_list: "fname_to_do_list", go_live_on_6_platforms: "fname_go_live_on_6_platforms", upload_video: "fname_videos", tp_title: "fname_text_post",
    ss_title: "fname_photo_slideshow", upload_photos: "fname_photos", announcements: "fname_announcements", my_virtual_battle_look: "fname_virtual_look", contest_pending_requests: "fname_contest_invitations" };
  const vkFor = (l: SideLink) => EXTRA_VK[l.label] ?? vkByHref.get(l.to) ?? vkByLabel.get(l.label) ?? vkByBase.get(l.to.split("?")[0]);
  // Steve, 2026-11-29: "Please transfer all the explanation of all the features from this page [Bingg Bongg
  // Features] to these pages [Settings > Features]" — each row shows its feature's one-line explanation under the name.
  const blurbByKey = new Map<string, StringKey>();
  FEATURES.flatMap((sec) => sec.features).forEach((f) => {
    if (!f.blurbKey) return;
    if (!blurbByKey.has(f.labelKey ?? f.nameKey)) blurbByKey.set(f.labelKey ?? f.nameKey, f.blurbKey);
    if (!blurbByKey.has(f.nameKey)) blurbByKey.set(f.nameKey, f.blurbKey);
    if (f.videoKey && !blurbByKey.has(f.videoKey)) blurbByKey.set(f.videoKey, f.blurbKey);
  });
  // The three rows that never had a directory tile.
  blurbByKey.set("contest_pending_requests", "fblurb_contest_requests"); blurbByKey.set("ic_one_video", "fblurb_one_video"); blurbByKey.set("share_profile", "fblurb_share_profile");
  const blurbFor = (l: SideLink): StringKey | undefined => blurbByKey.get(l.label) ?? (vkFor(l) ? blurbByKey.get(vkFor(l) as string) : undefined);
  const { lang } = useT();
  const [videos, setVideos] = useState<Record<string, string>>({});
  const [playing, setPlaying] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    fetchFeatureVideos(lang).then((v) => { if (live) setVideos(v); });
    return () => { live = false; };
  }, [lang]);
  // One feed in the list's order, so the player scrolls on to the next feature's video.
  const feed: { key: string; item: PlayerItem }[] = [];
  featuresAZ.forEach((l) => {
    const vk = vkFor(l);
    if (!vk || !videos[vk] || feed.some((x) => x.key === l.to + l.label)) return;
    feed.push({ key: l.to + l.label, item: { url: videos[vk], title: t(l.label as StringKey), sources: featureVideoSources[vk], trackKey: vk, trackLabel: translate("en", l.label as StringKey) } });
  });
  const featureRow = (l: SideLink) => {
    const at = feed.findIndex((x) => x.key === l.to + l.label);
    return (
      <div key={l.to + l.label} className="feat-video-row">
        <div className="feat-video-row-link">
          <SideLinkItem link={l} onSignOut={signOut} big />
          {blurbFor(l) && <div className="feat-row-blurb">{t(blurbFor(l) as StringKey)}</div>}
        </div>
        {at >= 0 && (
          <button type="button" className="feat-video-btn" onClick={() => setPlaying(at)} aria-label={`${t("video")} · ${t(l.label as StringKey)}`}>
            ▶ {t("video")}
          </button>
        )}
      </div>
    );
  };
  // /settings#features (the Bingg Bongg page's "Features" box, Steve 2026-11-25) opens at the Features
  // list. Run after paint; again once anything above has loaded and pushed it down.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== "#features") return;
    // Below the sticky top bar, not under it.
    const go = () => {
      const box = document.getElementById("features");
      if (!box) return;
      const bar = document.querySelector("header.nav")?.getBoundingClientRect().height ?? 0;
      window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + window.scrollY - bar - 8) });
    };
    const a = window.setTimeout(go, 50);
    const b = window.setTimeout(go, 700);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [hash]);
  return (
    <>
      {/* Steve, 2026-11-29: "On top you can add exactly how many features and videos Bingg Bongg has in real time."
          Counted from this list and the server's feature videos each time the page opens. */}
      {Object.keys(videos).length > 0 && (
        <div className="feat-count">{featuresAZ.length.toLocaleString()} {t("set_box_features")} · {Object.keys(videos).length.toLocaleString()} {t("videos")}</div>
      )}
      <SettingsBox id="features" title={t("set_box_features")}>{featuresAZ.map(featureRow)}</SettingsBox>
      {playing != null && feed.length > 0 && (
        <FeatureVideoPlayer items={feed.map((x) => x.item)} start={playing} onClose={() => setPlaying(null)} country={user?.country} />
      )}
    </>
  );
}

/** The whole Settings list as a page — what phones and narrow screens use instead of the sidebar. Features moved to
 *  the Bingg Bongg Information page (Steve, 2026-11-30: "remove the feature section from settings"). */
export function SettingsHubPage() {
  const { t } = useT();
  const { user, isLoggedIn, signOut } = useSession();
  const contestOn = useContestOn();
  const podcastOn = usePodcastEnabled();
  const all = sidebarSections(user?.id ?? null, contestOn, podcastOn).flatMap((sec) => sec.links)
    .filter((l) => !l.needsLogin || isLoggedIn);
  const byRoute = new Map(all.map((l) => [l.to, l]));
  const pick = (routes: string[]) => routes.map((r) => byRoute.get(r)).filter((l): l is SideLink => !!l);
  const store = all.filter((l) => l.external);
  const row = (l: SideLink) => <SideLinkItem key={l.to + l.label} link={l} onSignOut={signOut} big />;
  const box2 = pick(BOX_SETTINGS);
  const box5 = pick(BOX_LAST);
  const boxTop = pick(["/settings/delete-account"]);
  return (
    <Page title={t("settings")}>
      {/* Steve, 2026-11-28: "Total Members On Bingg Bongg" above Delete Account. */}
      <MemberCountBox />
      {boxTop.length > 0 && <SettingsBox>{boxTop.map(row)}</SettingsBox>}
      {isLoggedIn && <SettingsBox title={t("set_box_switches")}><SettingsSwitches /></SettingsBox>}
      {box2.length > 0 && <SettingsBox title={t("set_box_settings")}>{box2.map(row)}</SettingsBox>}
      <SettingsBox title={t("general")}>{pick(BOX_GENERAL).map(row)}{store.map(row)}</SettingsBox>
      {box5.length > 0 && <SettingsBox>{box5.map(row)}</SettingsBox>}
      {/* The sidebar that normally carries this is hidden under 900px, and a phone is how most
          people see the site — so who operates it has to be reachable here too. */}
      <SiteFooter />
    </Page>
  );
}

/** Box 1: every switch, saved the moment it is flipped (the same fields as Account settings). */
function SettingsSwitches() {
  const { t } = useT();
  const { user, refresh } = useSession();
  const [me, setMe] = useState<MyUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [dm, setDm] = useState<DmSettings | null>(null);
  const { setToast, el } = useToast();
  useEffect(() => {
    if (!user) return;
    post<MyUser>("fetchMyUserDetails", { my_user_id: user.id }).then((r) => { if (r.status && r.data) setMe(r.data); }).catch(() => undefined);
    fetchDmSettings(user.id).then(setDm).catch(() => undefined);
  }, [user]);
  if (!me) return <Loading />;
  async function save(fields: Record<string, unknown>) {
    if (!user) return;
    setBusy(true);
    try {
      const r = await post<MyUser>("updateUserDetails", { user_id: user.id, ...fields });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_save"));
      setMe((m) => ({ ...(m ?? {} as MyUser), ...(r.data ?? {}), ...fields } as MyUser));
      refresh();
    } catch (e) { setToast((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <>
      {TOGGLES.map((tog) => (
        <label key={tog.key} className="row" style={{ padding: "12px 14px", borderBottom: "1px solid var(--line)", cursor: "pointer" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>{t(tog.label)}</div>
            <div className="muted" style={{ fontSize: 12 }}>{t(tog.hint)}</div>
          </div>
          <input type="checkbox" className="switch" disabled={busy} checked={toggleOn(me[tog.key], tog.defaultOn)} onChange={(e) => save({ [tog.key]: e.target.checked ? 1 : 0 })} />
        </label>
      ))}
      <CountryBattleReminderToggle row initial={me.country_battle_reminders == null ? null : on(me.country_battle_reminders)} />
      {dm && (
        <label className="row" style={{ padding: "12px 14px", cursor: "pointer" }}>
          <div style={{ flex: 1 }}><div style={{ fontWeight: 700 }}>{t("dm_settings_title")}</div></div>
          <input type="checkbox" className="switch" checked={!!dm.dm_open} onChange={(e) => {
            const open = e.target.checked;
            setDm({ ...dm, dm_open: open });
            if (user) setDmOpen(user.id, open).then((r) => setDm(r ?? dm)).catch(() => setDm(dm));
          }} />
        </label>
      )}
      <BattleAsksToggle />
      {el}
    </>
  );
}

/** Steve, 2026-12-01: "Regarding the question Do you wanna battle, keep it for every one ... Please add a toggle
 *  switch just for that feature, if they don't want anyone to send them this push notification." */
function BattleAsksToggle() {
  const { t } = useT();
  const { user } = useSession();
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    if (!user) return;
    post<{ on: number }>("fetchBattleAsks", { my_user_id: user.id })
      .then((r) => setOn(Number((r.data as { on?: number } | undefined)?.on ?? 1) === 1)).catch(() => setOn(true));
  }, [user]);
  if (!user || on === null) return null;
  return (
    <label className="row" style={{ padding: "12px 14px", borderTop: "1px solid var(--line)", cursor: "pointer" }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700 }}>{t("battle_asks_title")}</div>
        <div className="muted" style={{ fontSize: 12 }}>{t("battle_asks_hint")}</div>
      </div>
      <input type="checkbox" className="switch" checked={on} onChange={(e) => {
        const next = e.target.checked;
        setOn(next);
        post<{ on: number }>("setBattleAsks", { my_user_id: user.id, on: next ? 1 : 0 })
          .then((r) => { if (!r.status) setOn(!next); }).catch(() => setOn(!next));
      }} />
    </label>
  );
}

export function ComingSoonPage({ titleKey, noteKey }: { titleKey: StringKey; noteKey: StringKey }) {
  // Keys, not text: this is rendered from App, which is where the LanguageProvider itself lives,
  // so a t() called up there would read the context from above the provider and always answer in
  // English. Translating here keeps it under the provider.
  const { t } = useT();
  return (
    <Page title={t(titleKey)}>
      <div className="card pad">
        <p className="soft" style={{ marginTop: 0 }}>{t(noteKey)}</p>
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>{t("this_page_is_on_the_way_for_the_web_it_a")}</p>
      </div>
    </Page>
  );
}

// ---- Account settings (the toggles at the top of the phones' Settings) --------------------
interface MyUser extends UserSummary {
  is_notification?: number | string | null;
  show_liked_videos?: number | string | null;
  show_following_list?: number | string | null;
  allow_virtual_games?: number | string | null;
  wants_to_battle?: number | string | null;
  show_in_virtual_battles?: number | string | null;
  city?: string | null;
  state?: string | null;
}
// label/hint are translation KEYS: module-level data, translated where it is rendered.
// `defaultOn`: a missing value reads as ON (the server has not stored a choice yet).
const TOGGLES: { key: keyof MyUser; label: StringKey; hint: StringKey; defaultOn?: boolean }[] = [
  { key: "is_notification", label: "notify_me", hint: "push_notifications_from_the_app" },
  { key: "show_liked_videos", label: "show_your_liked_videos_to_users", hint: "others_can_see_the_videos_you_liked_on_y" },
  { key: "show_following_list", label: "show_your_following_list_to_users", hint: "others_can_see_who_you_follow" },
  { key: "allow_virtual_games", label: "allow_virtual_games", hint: "let_hosts_invite_you_to_virtual_games" },
  { key: "wants_to_battle", label: "i_want_someone_to_battle_with", hint: "show_you_in_find_a_battle_so_hosts_can_c" },
  // Virtual Country Battles (Steve, 2026-11-24: "All country battles and country VS country battles with all
  // virtual members... This is only temporary, once real members start coming in we will stop the virtual
  // battles."): ON by default, saved like show_liked_videos.
  { key: "show_in_virtual_battles", label: "vcb_show_me", hint: "vcb_show_me_sub", defaultOn: true },
];
const on = (v: unknown) => v === 1 || v === "1" || v === true;
const toggleOn = (v: unknown, defaultOn?: boolean) => (v == null || v === "" ? !!defaultOn : on(v));
/** DEV ONLY (never in a production build): /settings/account?vcbdemo=1 shows the toggles signed out, saving nowhere. */
const settingsDemo = () => import.meta.env.DEV && new URLSearchParams(window.location.search).has("vcbdemo");

export function AccountSettingsPage() {
  const { t } = useT();
  const { user, isLoggedIn, refresh } = useSession();
  const [me, setMe] = useState<MyUser | null>(null);
  const [fullname, setFullname] = useState("");
  const [bio, setBio] = useState("");
  // Your area (Steve, 2026-11-17): what the Nearby feed uses — typed here, never the browser's location.
  const [city, setCity] = useState("");
  const [areaState, setAreaState] = useState("");
  const [areaCountry, setAreaCountry] = useState("");
  const [countryRows, setCountryRows] = useState<{ name?: string | null; states?: { name?: string | null }[] }[]>([]);
  const [busy, setBusy] = useState(false);
  const { setToast, el } = useToast();
  useEffect(() => {
    if (!user && settingsDemo()) { setMe({ id: 1, username: "demo", fullname: "Demo Member" } as MyUser); return; }
    if (!user) return;
    post<MyUser>("fetchMyUserDetails", { my_user_id: user.id }).then((r) => {
      if (r.status && r.data) {
        setMe(r.data); setFullname(r.data.fullname ?? ""); setBio(r.data.bio ?? "");
        setCity(r.data.city ?? ""); setAreaState(r.data.state ?? ""); setAreaCountry(r.data.country ?? "");
      }
    }).catch(() => undefined);
  }, [user]);
  // The Nearby feed's "Edit Profile" lands on Your area.
  useEffect(() => {
    if (!me || window.location.hash !== "#your-area") return;
    const timer = window.setTimeout(() => document.getElementById("your-area")?.scrollIntoView({ behavior: "smooth", block: "center" }), 200);
    return () => window.clearTimeout(timer);
  }, [me]);
  useEffect(() => {
    post<{ countryStates?: { data?: { name?: string | null; states?: { name?: string | null }[] }[] } }>("fetchSettings", { x: 1 })
      .then((r) => setCountryRows(r.data?.countryStates?.data ?? []))
      .catch(() => undefined);
  }, []);
  const demo = !user && settingsDemo();
  if ((!isLoggedIn || !user) && !demo) return <NeedLogin />;
  async function save(fields: Record<string, unknown>) {
    if (demo) { setMe((m) => ({ ...(m ?? {} as MyUser), ...fields } as MyUser)); return; }
    if (!user) return;
    setBusy(true);
    try {
      const r = await post<MyUser>("updateUserDetails", { user_id: user.id, ...fields });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_save"));
      setMe((m) => ({ ...(m ?? {} as MyUser), ...(r.data ?? {}), ...fields } as MyUser));
      setToast("Saved.");
      refresh();
    } catch (e) { setToast((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <Page title={t("account_settings")}>
      {!me ? <Loading /> : (
        <>
          {/* Steve, 2026-11-12: "Please add it in settings/Account" — the invite link (code = username). */}
          <div style={{ marginBottom: 12 }}><InviteLinkCard code={me.username} /></div>
          <div className="card" style={{ marginBottom: 12 }}>
            {TOGGLES.map((tog) => (
              <label key={tog.key} className="row" style={{ padding: "12px 14px", borderBottom: "1px solid var(--line)", cursor: "pointer" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{t(tog.label)}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{t(tog.hint)}</div>
                </div>
                <input type="checkbox" className="switch" disabled={busy} checked={toggleOn(me[tog.key], tog.defaultOn)} onChange={(e) => save({ [tog.key]: e.target.checked ? 1 : 0 })} />
              </label>
            ))}
            {/* Country Battle v2 (Steve, 2026-11-03): "a push at 7:55 PM daily that members can turn
                off". The push is phone-only, but the setting is the member's, so it is here too. */}
            {!demo && <CountryBattleReminderToggle row initial={me.country_battle_reminders == null ? null : on(me.country_battle_reminders)} />}
          </div>
          <div className="card pad">
            <div className="row" style={{ marginBottom: 12 }}><Avatar user={me} size="lg" /><div><div style={{ fontWeight: 800 }}>{displayName(me)}</div><div className="muted">@{me.username}</div></div></div>
            <label className="soft" style={{ fontSize: 13 }}>{t("name")}</label>
            <input className="input" value={fullname} onChange={(e) => setFullname(e.target.value)} maxLength={60} style={{ width: "100%", marginBottom: 10 }} />
            <label className="soft" style={{ fontSize: 13 }}>{t("bio")}</label>
            <textarea className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} rows={3} style={{ width: "100%", marginBottom: 10 }} />
            <button className="btn" disabled={busy} onClick={() => save({ fullname, bio })}>{t("save_profile")}</button>
          </div>
          {/* Your area (Steve, 2026-11-17): the Nearby feed shows videos from here. */}
          <div className="card pad" id="your-area" style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 800, color: "var(--gold)" }}>📍 {t("nb_your_area")}</div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>{t("nb_area_help")}</div>
            <label className="soft" style={{ fontSize: 13 }}>{t("country")}</label>
            <GoldSelect ariaLabel={t("country")} placeholder="—" searchable value={areaCountry}
              options={[{ value: "", label: "—" }, ...countryRows.map((c) => ({ value: c.name ?? "", label: c.name ?? "" }))]}
              onChange={(v) => { setAreaCountry(v); setAreaState(""); }} style={{ marginBottom: 10 }} />
            <label className="soft" style={{ fontSize: 13 }}>{t("state")}</label>
            <GoldSelect ariaLabel={t("state")} placeholder="—" searchable value={areaState}
              disabled={!(countryRows.find((c) => c.name === areaCountry)?.states ?? []).length}
              options={[{ value: "", label: "—" }, ...(countryRows.find((c) => c.name === areaCountry)?.states ?? []).map((x) => ({ value: x.name ?? "", label: x.name ?? "" }))]}
              onChange={setAreaState} style={{ marginBottom: 10 }} />
            <label className="soft" style={{ fontSize: 13 }}>{t("city")}</label>
            <input className="input" value={city} onChange={(e) => setCity(e.target.value)} maxLength={100} style={{ width: "100%", marginBottom: 10 }} />
            <button className="btn" disabled={busy} onClick={() => save({ city: city.trim(), state: areaState, country: areaCountry })}>{t("save")}</button>
          </div>
        </>
      )}
      {el}
    </Page>
  );
}

// ---- Share profile + QR --------------------------------------------------------------------
export function ShareProfilePage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const { setToast, el } = useToast();
  if (!isLoggedIn || !user) return <NeedLogin />;
  const link = `${SITE}/profile/${user.id}`;
  const copy = () => navigator.clipboard.writeText(link).then(() => setToast(tt("link_copied"))).catch(() => setToast(tt("couldn_t_copy_select_the_link_and_copy_i")));
  return (
    <Page title={t("share_profile")}>
      <div className="card pad">
        <div className="row" style={{ marginBottom: 12 }}><Avatar user={user} size="lg" /><div><div style={{ fontWeight: 800 }}>{displayName(user)}</div><div className="muted">@{user.username}</div></div></div>
        <input className="input" readOnly value={link} style={{ width: "100%", marginBottom: 10 }} onFocus={(e) => e.target.select()} />
        <div className="row">
          <button className="btn" onClick={copy}>{t("copy_link")}</button>
          {typeof navigator.share === "function" && <button className="btn ghost" onClick={() => navigator.share({ title: displayName(user), url: link }).catch(() => undefined)}>{t("share")}</button>}
        </div>
      </div>
      {el}
    </Page>
  );
}

export function QrCodePage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  if (!isLoggedIn || !user) return <NeedLogin />;
  const link = `${SITE}/profile/${user.id}`;
  // Public profile link only — rendered by a QR image service until a local generator lands.
  const img = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&color=F0C420&bgcolor=000000&data=${encodeURIComponent(link)}`;
  return (
    <Page title={t("my_qr_code")}>
      <div className="card pad" style={{ display: "grid", placeItems: "center", gap: 10 }}>
        <img src={img} alt={t("qr_code_for_your_profile")} width={240} height={240} style={{ border: "1.5px solid var(--gold-border)", borderRadius: 12 }} />
        <div style={{ fontWeight: 800 }}>{displayName(user)}</div>
        <div className="muted" style={{ fontSize: 13 }}>{t("scan_to_open_your_profile_on_bingg_bongg")}</div>
      </div>
    </Page>
  );
}

// ---- Referrals ------------------------------------------------------------------------------
// Steve, 2026-09-24: the original cash-reward referral program is paused (backend flag
// referral_cash_program_enabled). Referrals now count for Simulcast free months/years, video-ad
// referral commissions and Share & Earn 10% — so no earnings boxes here, just the code and list.
interface Referral { id: number; user?: UserSummary; created_at?: string }
export function ReferralsPage() {
  const { t, tn } = useT();
  const { user, isLoggedIn } = useSession();
  const [list, setList] = useState<Referral[] | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const { setToast, el } = useToast();
  const load = useCallback(() => {
    if (!user) return;
    post<Referral[]>("fetchMyReferrals", { user_id: user.id, start: 0, count: 100 }).then((r) => setList(r.data ?? [])).catch(() => setList([]));
    // The member's own referral code (refer_code, e.g. STEVED123456) — the one an advertiser types
    // into "Referral Code (optional)" while uploading a video ad.
    post<{ refer_code?: string }>("fetchMyUserDetails", { my_user_id: user.id }).then((r) => setCode(r.data?.refer_code ?? null)).catch(() => undefined);
  }, [user]);
  useEffect(load, [load]);
  if (!isLoggedIn || !user) return <NeedLogin />;
  return (
    <Page title={t("referrals")}>
      <div className="card pad" style={{ marginBottom: 12 }}>
        <div className="muted" style={{ fontSize: 13 }}>{t("your_referral_code_anyone_who_signs_up_w")}</div>
        <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
          <span className="pill" style={{ fontSize: 15 }}>{code ?? "…"}</span>
          <button className="btn small ghost" disabled={!code} onClick={() => navigator.clipboard.writeText(code ?? "").then(() => setToast("Copied.")).catch(() => undefined)}>{t("copy")}</button>
          <span className="muted" style={{ fontSize: 12 }}>{tn("your_username_works_for_signups", <b>@{user.username}</b>)}</span>
        </div>
      </div>
      <div className="card pad" style={{ marginBottom: 12 }}>
        <b style={{ color: "var(--gold)" }}>{t("what_referrals_earn_you")}</b>
        <ul className="soft" style={{ fontSize: 14, margin: "8px 0 0", paddingLeft: 18 }}>
          <li>{tn("referral_perk_simulcast", <b>{t("simulcast_for_free")}</b>, <Link to="/settings/simulcast">{t("see_your_simulcast_status")}</Link>)}</li>
          <li>{tn("referral_perk_video_ad", <b>{t("video_ad_commission")}</b>)}</li>
          <li>{tn("referral_perk_share_and_earn", <b>{t("share_earn_10")}</b>)}</li>
        </ul>
      </div>
      <div className="card">
        <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}><b style={{ color: "var(--gold)" }}>{list ? t("people_you_referred_count", list.length) : t("people_you_referred")}</b></div>
        {list === null ? <Loading /> : list.length === 0 ? <p className="muted" style={{ padding: 14 }}>{t("nobody_yet")}</p> : list.map((r) => r.user ? <UserRow key={r.id} user={r.user} /> : null)}
      </div>
      {el}
    </Page>
  );
}

// ---- Blocked profiles -----------------------------------------------------------------------
export function BlockedProfilesPage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [list, setList] = useState<UserSummary[] | null>(null);
  const { setToast, el } = useToast();
  const load = useCallback(() => {
    if (!user) return;
    post<UserSummary[]>("fetchBlockedUsers", { user_id: user.id }).then((r) => setList(r.data ?? [])).catch(() => setList([]));
  }, [user]);
  useEffect(load, [load]);
  if (!isLoggedIn || !user) return <NeedLogin />;
  async function unblock(id: number) {
    if (!user || !list) return;
    const remaining = list.filter((u) => u.id !== id).map((u) => u.id).join(",");
    try {
      const r = await post("updateUserBlockList", { user_id: user.id, blocked_users: remaining || "0" });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_unblock"));
      setToast("Unblocked."); load();
    } catch (e) { setToast((e as Error).message); }
  }
  return (
    <Page title={t("blocked_profiles")}>
      <div className="card">
        {list === null ? <Loading /> : list.length === 0 ? <p className="muted" style={{ padding: 14 }}>{t("you_haven_t_blocked_anyone")}</p>
          : list.map((u) => <UserRow key={u.id} user={u} trailing={<button className="btn small ghost" onClick={() => unblock(u.id)}>{t("unblock")}</button>} />)}
      </div>
      {el}
    </Page>
  );
}

// ---- Messages from members ------------------------------------------------------------------
// Steve, 2026-11-09: "Also give the account holder to block messages from any member or all
// members with an on/off Toggle switch." One switch for everyone, plus the members stopped one at
// a time from their profile's ⋮ menu, each with an Allow button.
export function MessagesFromMembersPage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [settings, setSettings] = useState<DmSettings | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const { setToast, el } = useToast();
  useEffect(() => {
    if (!user) return;
    let alive = true;
    void fetchDmSettings(user.id).then((s) => { if (alive) setSettings(s); });
    return () => { alive = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!isLoggedIn || !user) return <NeedLogin />;

  async function toggle() {
    if (!user || !settings || busy) return;
    const next = !settings.dm_open;
    setBusy(true);
    setSettings({ ...settings, dm_open: next });
    const r = await setDmOpen(user.id, next);
    setBusy(false);
    if (!r) { setSettings({ ...settings }); setToast(t("dm_couldnt_save")); return; }
    setSettings(r);
    setToast(t(r.dm_open ? "dm_open_on_done" : "dm_open_off_done"));
  }

  async function allow(u: UserSummary) {
    if (!user || !settings || busy) return;
    setBusy(true);
    const r = await setDmBlock(user.id, u.id, false);
    setBusy(false);
    if (!r) { setToast(t("dm_couldnt_save")); return; }
    setSettings({ ...settings, blocked: settings.blocked.filter((b) => b.id !== u.id) });
    setToast(t("dm_allowed_done", u.username || displayName(u)));
  }

  return (
    <Page title={t("dm_settings_title")}>
      {settings === undefined ? <Loading />
        : settings === null ? <Notice error>{t("dm_settings_unavailable")}</Notice>
        : (
          <>
            <div className="card" style={{ marginBottom: 12 }}>
              <label className="dm-open-row">
                <span aria-hidden>✉️</span>
                <span className="dm-open-label">{t("dm_settings_title")}</span>
                <input type="checkbox" className="switch" checked={settings.dm_open} disabled={busy} onChange={() => void toggle()} />
              </label>
              <p className="dm-open-note">{t("dm_settings_note")}</p>
            </div>
            <div className="card">
              <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}><b style={{ color: "var(--gold)" }}>{t("dm_stopped_list")}</b></div>
              {settings.blocked.length === 0
                ? <p className="muted" style={{ padding: 14 }}>{t("dm_stopped_none")}</p>
                : settings.blocked.map((u) => (
                  <UserRow key={u.id} user={u}
                    trailing={<button className="btn small" disabled={busy} onClick={(e) => { e.preventDefault(); e.stopPropagation(); void allow(u); }}>{t("dm_allow")}</button>} />
                ))}
            </div>
          </>
        )}
      {el}
    </Page>
  );
}

// ---- My Moderators --------------------------------------------------------------------------
interface ModRow { id: number; moderator_user_id: number; moderator?: UserSummary }
export function ModeratorsPage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [list, setList] = useState<ModRow[] | null>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<UserSummary[]>([]);
  const { setToast, el } = useToast();
  const load = useCallback(() => {
    if (!user) return;
    post<unknown>("fetchMyModerators", { my_user_id: user.id }).then((r) => setList(((r as { moderators?: ModRow[] }).moderators) ?? [])).catch(() => setList([]));
  }, [user]);
  useEffect(load, [load]);
  useEffect(() => {
    if (!q.trim() || !user) { setResults([]); return; }
    const t = setTimeout(() => post<UserSummary[]>("searchUser", { keyword: q.trim(), start: 0, count: 10, my_user_id: user.id }).then((r) => setResults((r.data ?? []).filter((u) => u.id !== user.id))).catch(() => undefined), 300);
    return () => clearTimeout(t);
  }, [q, user]);
  if (!isLoggedIn || !user) return <NeedLogin />;
  async function change(endpoint: "addPersonalModerator" | "removePersonalModerator", id: number) {
    if (!user) return;
    try {
      const r = await post(endpoint, { my_user_id: user.id, moderator_user_id: id });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_update_moderators"));
      setToast(endpoint === "addPersonalModerator" ? "Moderator added." : "Moderator removed."); setQ(""); load();
    } catch (e) { setToast((e as Error).message); }
  }
  return (
    <Page title={t("my_moderators")}>
      <p className="muted" style={{ fontSize: 13 }}>{t("moderators_can_pause_chat_and_keep_your")}</p>
      <div className="card pad" style={{ marginBottom: 12 }}>
        <input className="input" placeholder={t("search_a_member_to_add")} value={q} onChange={(e) => setQ(e.target.value)} style={{ width: "100%" }} />
        {results.map((u) => <UserRow key={u.id} user={u} trailing={<button className="btn small" onClick={() => change("addPersonalModerator", u.id)}>{t("add")}</button>} />)}
      </div>
      <div className="card">
        <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}><b style={{ color: "var(--gold)" }}>{list ? t("your_moderators_count", list.length) : t("your_moderators")}</b></div>
        {list === null ? <Loading /> : list.length === 0 ? <p className="muted" style={{ padding: 14 }}>{t("no_moderators_yet")}</p>
          : list.map((m) => m.moderator ? <UserRow key={m.id} user={m.moderator} trailing={<button className="btn small ghost" onClick={() => change("removePersonalModerator", m.moderator_user_id)}>{t("remove")}</button>} /> : null)}
      </div>
      {el}
    </Page>
  );
}

// ---- Simulcast ------------------------------------------------------------------------------
interface SimDest { platform: string; label: string; guaranteed: boolean; note?: string; default_rtmp_url?: string; rtmp_url?: string; has_key: boolean; is_enabled: boolean }
interface SimOverview { enabled: boolean; show_platform_tiles?: boolean; free_year_referrals?: number; lifetime_referrals?: number; daily_price: number; monthly_price: number; status: string; is_entitled: boolean; paid_until?: string | null; cash_wallet: number; referrals_this_month: number; referrals_needed_for_free_month: number; next_month_free: boolean; destinations: SimDest[] }
export function SimulcastPage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [ov, setOv] = useState<SimOverview | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [rtmp, setRtmp] = useState("");
  const [key, setKey] = useState("");
  const { setToast, el } = useToast();
  const load = useCallback(() => { post<SimOverview>("fetchSimulcastOverview", { user_id: user?.id }).then((r) => { if (r.status && r.data) setOv(r.data); }).catch(() => undefined); }, [user]);
  useEffect(load, [load]);
  if (!isLoggedIn || !user) return <NeedLogin />;
  async function save(platform: string, enabled: boolean) {
    try {
      const r = await post("saveSimulcastDestination", { platform, rtmp_url: rtmp, stream_key: key, is_enabled: enabled ? 1 : 0 });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_save"));
      setToast("Saved."); setEditing(null); setKey(""); load();
    } catch (e) { setToast((e as Error).message); }
  }
  async function remove(platform: string) {
    try {
      const r = await post("deleteSimulcastDestination", { platform });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_remove"));
      setToast("Removed."); load();
    } catch (e) { setToast((e as Error).message); }
  }
  // Steve, 2026-09-26: "one video tile for each platform on Simulcast ... make this an option".
  // The tiles themselves show in the phone apps' live room (the web doesn't simulcast yet).
  async function toggleTiles(on: boolean) {
    try {
      const r = await post("saveSimulcastOptions", { user_id: user?.id, show_platform_tiles: on ? 1 : 0 });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_save"));
      load();
    } catch (e) { setToast((e as Error).message); }
  }
  async function toggle(d: SimDest, enabled: boolean) {
    try {
      const r = await post("saveSimulcastDestination", { platform: d.platform, is_enabled: enabled ? 1 : 0 });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_update"));
      load();
    } catch (e) { setToast((e as Error).message); }
  }
  return (
    <Page title={t("simulcast")}>
      <p className="muted" style={{ fontSize: 13 }}>{t("go_live_once_on_bingg_bongg_and_be_live")}</p>
      {!ov ? <Loading /> : (
        <>
          {/* Steve, 2026-09-24: "Bingg Bongg should be on top of the list … once you connect with
              Bingg Bongg we will be able to connect you to all these social media platforms at the
              same time." */}
          <div className="card pad" style={{ marginBottom: 10, borderWidth: 2 }}>
            <div className="row">
              <div style={{ flex: 1 }}>
                <b style={{ color: "var(--gold)", fontSize: 17 }}>{t("simulcast_bingg_bongg_live")}</b>
                <div className="soft" style={{ fontSize: 13 }}>{t("simulcast_bingg_bongg_note")}</div>
              </div>
              <span className="pill live">{t("simulcast_connected")}</span>
            </div>
          </div>
          <div className="card pad" style={{ marginBottom: 12 }}>
            <div className="row" style={{ flexWrap: "wrap", gap: 16 }}>
              <div><div className="muted" style={{ fontSize: 12 }}>{t("status")}</div><div style={{ fontWeight: 800, color: "var(--gold)" }}>{ov.is_entitled ? "Active" : ov.status}</div></div>
              <div><div className="muted" style={{ fontSize: 12 }}>{t("price")}</div><div style={{ fontWeight: 800 }}>{t("price_per_day_and_month", Number(ov.daily_price).toFixed(2), Number(ov.monthly_price).toFixed(2))}</div></div>
              {ov.paid_until && <div><div className="muted" style={{ fontSize: 12 }}>{t("paid_until")}</div><div style={{ fontWeight: 800 }}>{String(ov.paid_until).slice(0, 10)}</div></div>}
              <div><div className="muted" style={{ fontSize: 12 }}>{t("referrals_this_month")}</div><div style={{ fontWeight: 800 }}>{ov.referrals_this_month} / {ov.referrals_needed_for_free_month}{ov.next_month_free ? " · next month free!" : ""}</div></div>
              <label className="row" style={{ gap: 8, cursor: "pointer", width: "100%" }}>
                <input type="checkbox" checked={ov.show_platform_tiles ?? true} onChange={(e) => toggleTiles(e.target.checked)} />
                <span style={{ fontSize: 13 }}>{t("show_a_tile_for_each_platform_while_i_m")}</span>
              </label>
            </div>
            <div className="soft" style={{ fontSize: 13, marginTop: 10 }}>
              {t("every_n_referrals_free_month", ov.referrals_needed_for_free_month)}
              {ov.free_year_referrals ? ` ${t("n_lifetime_referrals_free_year", ov.free_year_referrals)}` : ""}
            </div>
          </div>
          {ov.destinations.map((d) => (
            <div key={d.platform} className="card pad" style={{ marginBottom: 10 }}>
              <div className="row">
                <div style={{ flex: 1 }}>
                  <b>{d.label}</b>{!d.guaranteed && <span className="muted" style={{ fontSize: 12 }}> · {d.note ?? t("may_need_rtmp_bridge")}</span>}
                  <div className="muted" style={{ fontSize: 12 }}>{d.has_key ? (d.is_enabled ? t("key_saved_sending") : t("key_saved_paused")) : t("no_stream_key_yet")}</div>
                </div>
                {d.has_key && <input type="checkbox" className="switch" checked={d.is_enabled} onChange={(e) => toggle(d, e.target.checked)} />}
                <button className="btn small ghost" onClick={() => { setEditing(editing === d.platform ? null : d.platform); setRtmp(d.rtmp_url ?? d.default_rtmp_url ?? ""); setKey(""); }}>{d.has_key ? t("change") : t("set_up")}</button>
                {d.has_key && <button className="btn small ghost" style={{ color: "var(--red)", borderColor: "var(--red)" }} onClick={() => remove(d.platform)}>{t("remove")}</button>}
              </div>
              {editing === d.platform && (
                <div style={{ marginTop: 10 }}>
                  <label className="soft" style={{ fontSize: 13 }}>{t("stream_url_rtmp_or_rtmps")}</label>
                  <input className="input" value={rtmp} onChange={(e) => setRtmp(e.target.value)} style={{ width: "100%", marginBottom: 8 }} />
                  <label className="soft" style={{ fontSize: 13 }}>{t("simulcast_key_hint")}</label>
                  <input className="input" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={d.has_key ? "Leave empty to keep the saved key" : ""} style={{ width: "100%", marginBottom: 8 }} />
                  <div className="row"><button className="btn small" onClick={() => save(d.platform, true)}>{t("save_address")}</button><button className="btn small ghost" onClick={() => setEditing(null)}>{t("cancel")}</button></div>
                </div>
              )}
            </div>
          ))}
        </>
      )}
      {el}
    </Page>
  );
}

// ---- Advertise ------------------------------------------------------------------------------
interface VideoAdStats { summary_text?: string; total_views?: number; period_views?: number; days_left?: number; spend_so_far?: number; cost_per_view?: number; period_clicks?: number; cost_per_click?: number; click_rate?: number; last_period_views?: number; last_period_clicks?: number; last_period_spend?: number; last_period_cost_per_view?: number }
interface VideoAd { id: number; company_name?: string; status?: string; thumb_path?: string; advertiser_monthly_price?: number; next_billing_date?: string; started_at?: string; stats?: VideoAdStats }

interface AdCash { balance?: number; minimum_deposit?: number; ad_credit_balance?: number; ad_credit_expires_at?: string | null; advertising_spendable?: number; transactions?: { id: number; amount: number; type: string; note?: string; created_at?: string }[] }
/** Money with thousands separators. A partner credit runs to six figures, and "$100000.00" is
 *  genuinely hard to read at a glance. */
const usd = (n: number) => `$${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "2027-09-30" -> "30 September 2027", built in LOCAL time.
 *  new Date("2027-09-30") parses as UTC midnight, so anywhere west of Greenwich it renders as the
 *  29th — which is exactly what the first version of this did. Splitting the parts avoids the
 *  shift entirely. Falls back to the raw string rather than dropping the date. */
function longDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

export function AdvertisePage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [ads, setAds] = useState<VideoAd[] | null>(null);
  const [cash, setCash] = useState<AdCash | null>(null);
  useEffect(() => {
    if (!user) return;
    post<VideoAd[]>("fetchMyVideoAds", { my_user_id: user.id }).then((r) => setAds(r.data ?? [])).catch(() => setAds([]));
    // .data, not the envelope — this cast used to be `r as unknown as AdCash`, which put the
    // whole {status, data} object into `cash`, so `cash.balance` was always undefined and the
    // card showed $0.00 no matter how much the member had deposited.
    post<AdCash>("fetchMyAdCashAccount", { my_user_id: user.id }).then((r) => setCash(r.data ?? {})).catch(() => undefined);
  }, [user]);
  if (!isLoggedIn || !user) return <NeedLogin />;
  return (
    <Page title={t("advertise")}>
      {/* Steve, 2026-09-30: "The same that you did for ios and android do it for the [web]" — both
          apps' Advertise pages are now a centred balance card (big gold amount, its label under
          it, no "Ad" in the wording) with the funding action as a gold-ringed capsule BELOW the
          card rather than a small button tucked inside it. Matched here. */}
      <div className="card pad center" style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 800, color: "var(--gold)", fontSize: 30, lineHeight: 1.1 }}>{usd(cash?.balance ?? 0)}</div>
        <div style={{ color: "var(--gold)", fontSize: 13, marginTop: 2 }}>{t("ad_cash_account_balance")}</div>
        {/* Steve, 2026-09-30: admin-granted advertising credit is a SEPARATE balance that can only
            buy video ads — never a Shop listing or Photos storage — and it can expire. Shown as its
            own line rather than added into the figure above, because merging them would tell a
            partner they have money they can't actually spend on everything. */}
        {Number(cash?.ad_credit_balance ?? 0) > 0 && (
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--gold-border)" }}>
            <div style={{ fontWeight: 800, color: "var(--gold-bright)", fontSize: 22, lineHeight: 1.1 }}>
              + {usd(cash?.ad_credit_balance ?? 0)}
            </div>
            <div style={{ color: "var(--gold)", fontSize: 13, marginTop: 2 }}>{t("advertising_credit")}</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              {t("for_video_ads_only")}
              {cash?.ad_credit_expires_at ? t("expires_on_suffix", longDate(cash.ad_credit_expires_at)) : ""}
            </div>
          </div>
        )}
      </div>
      <div className="center" style={{ marginBottom: 12 }}>
        <button className="btn" onClick={async () => {
          // Same flow as the app: a 30-minute deposit session whose token opens the Fund page.
          const r = await post<unknown>("startAdCashDepositSession", { my_user_id: user.id }).catch(() => null);
          const url = (r as { url?: string } | null)?.url;
          if (url) window.open(url, "_blank", "noopener"); else showGoldAlert(r?.message ?? tt("couldn_t_open_the_funding_page"));
        }}>{t("add_money_to_your_cash_account")}</button>
        {/* The apps pair that capsule with a "+ Create Ad" one — Steve, 2026-09-30: "Build it the
            same way it works on ios". Same flow now lives at /settings/advertise/new. */}
        <div style={{ marginTop: 10 }}><Link className="btn" to="/settings/advertise/new">{t("create_ad")}</Link></div>
      </div>
      <div className="card">
        <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}><b style={{ color: "var(--gold)" }}>{ads ? t("my_ads_count", ads.length) : t("my_ads")}</b></div>
        {ads === null ? <Loading /> : ads.length === 0 ? <p className="muted" style={{ padding: 14 }}>{t("no_ads_yet")}</p> : ads.map((a) => (
          <div key={a.id} className="row" style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}>
            <div style={{ flex: 1 }}><b>{a.company_name ?? `Ad #${a.id}`}</b><div className="muted" style={{ fontSize: 12 }}>{a.status ?? ""}{a.advertiser_monthly_price ? ` · $${Number(a.advertiser_monthly_price).toFixed(2)}/month` : ""}{a.next_billing_date ? ` · next bill ${String(a.next_billing_date).slice(0, 10)}` : ""}</div></div>
            {a.stats?.summary_text && (
              /* Steve, 2026-10-04 set the exact wording; the server writes the whole block so
                 the website and both apps read identically. */
              <div style={{ minWidth: 260, marginRight: 10, whiteSpace: "pre-line", fontSize: 13 }}>
                {a.stats.summary_text}
              </div>
            )}
            <div style={{ display: "grid", gap: 6, justifyItems: "end" }}>
              <span className="pill">{a.status ?? "—"}</span>
              {/* Steve, 2026-10-31: the full Ads Analytics page for this ad. */}
              <Link className="btn small" to={`/settings/advertise/${a.id}/analytics`}>{t("aa_open")}</Link>
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}

// ---- Find a Battle --------------------------------------------------------------------------
interface BattleUser { id: number; fullname?: string; username?: string; profile_image?: string | null; country?: string; presence: "live" | "active"; team_label?: string | null }
interface BattleSearchResult { status: boolean; active?: boolean; eligible?: boolean; country?: string | null; country_flag?: string; my_country?: string | null; data?: BattleUser[] }
interface CountryRow { country: string; flag: string; count: number; is_mine: boolean }

export function FindABattlePage() {
  const { t, tn } = useT();
  const { user, isLoggedIn } = useSession();
  const [tab, setTab] = useState<"country" | "global">("country");
  const [countries, setCountries] = useState<CountryRow[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [result, setResult] = useState<BattleSearchResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    post<CountryRow[]>("fetchBattleSearchCountries", { user_id: user.id }).then((r) => {
      const list = r.data ?? [];
      setCountries(list);
      const mine = list.find((c) => c.is_mine);
      if (mine) setSelectedCountry(mine.country);
    }).catch(() => undefined);
  }, [user]);

  const fetchList = useCallback(async (scope: "country" | "global", country?: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const params: Record<string, unknown> = { user_id: user.id, scope };
      if (scope === "country" && country) params.country = country;
      const r = await post<BattleSearchResult>("fetchBattleSearchList", params);
      setResult(r.status ? (r.data ?? null) as unknown as BattleSearchResult : null);
    } catch { setResult(null); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (tab === "country" && selectedCountry) fetchList("country", selectedCountry);
    else if (tab === "global") fetchList("global");
  }, [tab, selectedCountry, user, fetchList]);

  if (!isLoggedIn || !user) return <NeedLogin />;

  const users = (result as unknown as { data?: BattleUser[] } | null)?.data ?? [];

  return (
    <Page title={t("find_a_battle")}>
      <p className="muted" style={{ fontSize: 13 }}>{tn("find_a_battle_explainer", <a href="/settings/account" style={{ color: "var(--gold)" }}>{t("account_settings")}</a>)}</p>
      <div className="row" style={{ gap: 8, marginBottom: 12 }}>
        {(["country", "global"] as const).map((t) => (
          <button key={t} className={`btn small${tab === t ? "" : " ghost"}`} onClick={() => setTab(t)}>{t === "country" ? "By Country" : "Global"}</button>
        ))}
      </div>
      {tab === "country" && (
        <div className="card pad" style={{ marginBottom: 10 }}>
          <GoldSelect
            ariaLabel={t("battle_tab_country")}
            placeholder={t("battle_tab_country")}
            searchable
            value={selectedCountry ?? ""}
            options={countries.map((c) => ({ value: c.country, label: `${c.flag} ${c.country} (${c.count})` }))}
            onChange={setSelectedCountry}
          />
        </div>
      )}
      <div className="card">
        {loading ? <Loading /> : users.length === 0
          ? <p className="muted" style={{ padding: 14 }}>{t("nobody_here_right_now_check_back_in_a_fe")}</p>
          : users.map((u) => (
            <a key={u.id} href={`/profile/${u.id}`} className="row" style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)", textDecoration: "none", color: "inherit" }}>
              <Avatar user={{ ...u, profile_image: u.profile_image ?? undefined }} size="lg" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.fullname ?? u.username ?? `User ${u.id}`}</div>
                <div className="muted" style={{ fontSize: 12 }}>@{u.username}{u.country ? ` · ${u.country}` : ""}</div>
              </div>
              <span className={`pill${u.presence === "live" ? " live" : ""}`}>{u.presence === "live" ? "● LIVE" : "Active"}</span>
            </a>
          ))}
      </div>
    </Page>
  );
}

// ---- Contest pending requests ---------------------------------------------------------------
interface ContestInvite { id: number; talent_contest_id?: number; talent_contest?: { name?: string; description?: string }; invited_by?: { fullname?: string; username?: string; profile_image?: string } | null; created_at?: string }

export function ContestRequestsPage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [list, setList] = useState<ContestInvite[] | null>(null);
  const { setToast, el } = useToast();
  const load = useCallback(() => {
    if (!user) return;
    post<ContestInvite[]>("fetchUserInvitesToUserCreatedTalentContests", { user_id: user.id, start: 0, count: 50 }).then((r) => setList(r.data ?? [])).catch(() => setList([]));
  }, [user]);
  useEffect(load, [load]);
  if (!isLoggedIn || !user) return <NeedLogin />;
  async function reject(inviteId: number) {
    if (!user) return;
    try {
      const r = await post("rejectTalentContestInvite", { user_id: user.id, invite_id: inviteId });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_reject_invite"));
      setToast(tt("invite_removed")); load();
    } catch (e) { setToast((e as Error).message); }
  }
  return (
    <Page title={t("contest_pending_requests")}>
      <p className="muted" style={{ fontSize: 13 }}>{t("invitations_to_talent_contests_that_are")}</p>
      <div className="card">
        {list === null ? <Loading /> : list.length === 0
          ? <p className="muted" style={{ padding: 14 }}>{t("no_pending_invites")}</p>
          : list.map((inv) => (
            <div key={inv.id} className="row" style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)", flexWrap: "wrap", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{inv.talent_contest?.name ?? `Contest #${inv.talent_contest_id}`}</div>
                {inv.talent_contest?.description && <div className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inv.talent_contest.description}</div>}
                {inv.invited_by && <div className="muted" style={{ fontSize: 12 }}>{t("invited_by", inv.invited_by.fullname ?? `@${inv.invited_by.username}`)}</div>}
              </div>
              <button className="btn small ghost" style={{ color: "var(--red)", borderColor: "var(--red)" }} onClick={() => reject(inv.id)}>{t("remove")}</button>
            </div>
          ))}
      </div>
      {el}
    </Page>
  );
}

// ---- Support --------------------------------------------------------------------------------
// Support (Steve, 2026-09-26: "Bingg Bongg Assistant" — Claude answers members instantly, in
// their language; money / account / safety topics are handed to a person). The reply comes back
// on the send call itself (data.reply) and on getUserSupport for the latest message.
interface SupportReply { id: number; reply?: string | null; replied_by?: string | null; needs_human?: boolean; language?: string | null; voice_token?: string | null }
/** "Reason For This Support" (Steve, 2026-10-17) — the list is the server's, so he can add a
 *  reason from the admin panel without a release on any platform. */
interface SupportReasonRow { id: number; label: string }
export function SupportPage() {
  const { t, tn, lang } = useT();
  // Bea, the talking Assistant (Steve, 2026-11-16).
  const bea = useBea();
  const [beaLang, setBeaLang] = useState(beaLanguage);
  useEffect(() => { bea.greetOnce(beaLang || lang); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState<SupportReply | null>(null);
  const [translating, setTranslating] = useState(false);

  // Steve, 2026-11-16: "when i switch the language to Tagalog the same message should change to
  // Tagalog" — the answer on screen becomes the picked language ("" = as first written) and Bea reads it.
  function translateReply(code: string) {
    if (!reply || reply.replied_by !== "assistant" || !reply.voice_token) return;
    setTranslating(true);
    post<{ reply?: string; audio?: string | null }>("supportTranslateReply",
      { message_id: reply.id, voice_token: reply.voice_token, language: code, user_id: user?.id ?? 0 })
      .then((r) => {
        if (!r.status || !r.data?.reply) return;
        const text = r.data.reply;
        setReply((cur) => (cur ? { ...cur, reply: text } : cur));
        if (r.data.audio) bea.play(r.data.audio);
      })
      .catch(() => undefined)
      .finally(() => setTranslating(false));
  }
  const [reasons, setReasons] = useState<SupportReasonRow[]>([]);
  const [reason, setReason] = useState("");
  const { user } = useSession();

  // The dropdown only appears once the list arrives, so a backend without the endpoint yet
  // leaves the page exactly as it was rather than showing an empty box.
  useEffect(() => {
    let live = true;
    post<SupportReasonRow[]>("fetchSupportReasons", {})
      .then((r) => {
        if (!live) return;
        const list = r.data ?? [];
        setReasons(list);
        // Arrived from somewhere that knows what this is about — the CvC page's "Suggest a
        // country battle", for one. The reason is matched against the live list rather than
        // trusted, so a label that has since been renamed or removed simply does not preselect.
        const wanted = new URLSearchParams(window.location.search).get("reason");
        if (wanted) {
          const hit = list.find((x) => x.label.toLowerCase() === wanted.toLowerCase());
          if (hit) setReason(hit.label);
        }
      })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);

  // Steve, 2026-09-27: the page opens fresh every time — the answer card only shows right after
  // sending; every earlier question and answer lives in Archive (no getUserSupport on load).

  async function send() {
    if (!msg.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await post<SupportReply>("sendSupportMessage", { message: msg.trim(), reason, reply_language: beaLang, user_id: user?.id ?? 0 });
      // Suspend Messages (Steve, 2026-11-13): a paused member gets the server's sentence ("paused until ...")
      // instead of a false "sent". Any other refusal shows its message the same way.
      if (r.status === false) { setError(r.message || tt("failed_to_send_message_please_try_again")); return; }
      if (r.data?.reply) setReply(r.data);
      setSent(true);
      // Bea speaks the Assistant's answer: the text shows at once, her voice follows.
      if (r.data?.replied_by === "assistant" && r.data.voice_token) {
        post<{ audio?: string | null }>("supportReplyVoice", { message_id: r.data.id, voice_token: r.data.voice_token, user_id: user?.id ?? 0 })
          .then((v) => { if (v.status && v.data?.audio) bea.play(v.data.audio); })
          .catch(() => undefined);
      }
    } catch {
      setError(tt("failed_to_send_message_please_try_again"));
    } finally {
      setBusy(false);
    }
  }

  const byAssistant = reply?.replied_by === "assistant";
  const replyCard = reply?.reply ? (
    <div className="card pad" style={{ marginBottom: 12, borderColor: "var(--gold-border)" }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: "var(--gold)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
        {byAssistant ? "💝 Bea · Bingg Bongg Assistant" : "Admin support replied"}
      </div>
      <p style={{ margin: 0, whiteSpace: "pre-wrap", opacity: translating ? 0.4 : 1 }}>{reply.reply}</p>
      {translating && <p style={{ margin: "8px 0 0", fontSize: 13, fontWeight: 700, color: "var(--gold)" }}>Translating…</p>}
      {byAssistant && <BeaRepeatButton bea={bea} />}
      {/* Steve, 2026-11-16: "Remove the button that says, This didn't help". The whole conversation
          is under Archive at the top ("no need to have 2 buttons that does the same thing"). */}
      {byAssistant && reply.needs_human && (
        <p className="muted" style={{ margin: "10px 0 0", fontSize: 13 }}>{t("a_bingg_bongg_team_member_will_get_back")}</p>
      )}
    </div>
  ) : null;

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      {/* Steve, 2026-09-26: "on top next to support text on the right side add the text 'Archive'
          ... when they click on Archive they will see all the old messages and their answers." */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <PageTitle>{t("support")}</PageTitle>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <GoldSelect value={beaLang} options={BEA_LANGUAGES} ariaLabel="Bea's language" style={{ width: 170 }}
            onChange={(code) => {
              if (code === beaLang) return;
              setBeaLang(code);
              setBeaLanguage(code);
              if (sent && reply?.replied_by === "assistant") { bea.stop(); translateReply(code); }
              else bea.greetAgain(code || lang);
            }} />
          <Link to="/settings/support/archive" className="btn small" style={{ background: "transparent", color: "var(--gold)", borderColor: "var(--gold-border)" }}>{t("archive")}</Link>
        </div>
      </div>
      {sent && <div className="card pad" style={{ marginBottom: 12 }}><BeaCard bea={bea} /></div>}
      {sent && replyCard}
      {sent ? (
        // "only one popup is needed the one with white text and repeat the answer" (Steve, 2026-11-16).
        <div className={byAssistant ? "" : "card pad"}>
          {!byAssistant && <p className="soft" style={{ margin: 0 }}>
            {reply?.reply ? "Message sent. Ask another question any time." : "Message sent. The Bingg Bongg team will get back to you."}
          </p>}
          <button className="btn small" onClick={() => { bea.stop(); setSent(false); setMsg(""); }} style={{ marginTop: 10, background: "transparent", color: "var(--gold)" }}>{t("send_another_message")}</button>
        </div>
      ) : (
        <div className="card pad">
          <BeaCard bea={bea} />
          {/* Steve, 2026-10-17: black plate, white border, gold text, centred — the dimmed
              grey was hard to read. */}
          <p style={{ marginTop: 0, marginBottom: 12, fontSize: 13, textAlign: "center", color: "var(--gold)", background: "#000", border: "1.5px solid #fff", borderRadius: 12, padding: 12 }}>
            {tn("support_intro", <Link to="/settings/support/archive" style={{ color: "var(--gold)", textDecoration: "underline" }}>{t("archive")}</Link>)}
          </p>
          {/* Share Your Idea (Steve, 2026-10-25): the bonus rules, shown while the idea reason
              is the one picked. */}
          {reason === IDEA_SUPPORT_REASON && (
            <div style={{ marginBottom: 12, fontSize: 14, color: "var(--gold)", background: "#000", border: "1.5px solid var(--gold-border)", borderRadius: 12, padding: 12, whiteSpace: "pre-line" }}>
              {t("idea_rules")}
            </div>
          )}
          {/* Steve, 2026-10-17: "In between the boxes add another drop-down box that says
              'Reason For This Support'." */}
          {reasons.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <GoldSelect
                value={reason}
                options={reasons.map((r) => ({ value: r.label, label: r.label }))}
                onChange={setReason}
                placeholder={t("reason_for_this_support")}
                ariaLabel={t("reason_for_this_support")}
              />
            </div>
          )}
          <textarea className="input" rows={5} placeholder={t("describe_your_issue")} value={msg} onChange={(e) => setMsg(e.target.value)} style={{ width: "100%", marginBottom: 10 }} />
          {error && <p style={{ color: "#f55", fontSize: 13, marginBottom: 8 }}>{error}</p>}
          <button className="btn" onClick={send} disabled={busy || !msg.trim()} style={{ background: "var(--gold-border)", color: "#000", borderColor: "var(--gold-border)" }}>
            {busy ? "Sending…" : "Send message"}
          </button>
        </div>
      )}
    </div>
  );
}

// Support → Archive (Steve, 2026-09-26): every message the member sent, newest first, with the
// answer it got (assistant or team) or "waiting for a reply".
interface SupportHistoryRow extends SupportReply { message?: string; replied_at?: string | null; created_at?: string }
function prettyDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
export function SupportArchivePage() {
  const { t } = useT();
  const { user } = useSession();
  const [rows, setRows] = useState<SupportHistoryRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    post<SupportHistoryRow[]>("getUserSupportHistory", { user_id: user.id })
      .then((r) => setRows(r.status ? (r.data ?? []) : []))
      .catch(() => setFailed(true));
  }, [user]);

  if (!user) return <NeedLogin />;
  return (
    <Page title={t("support_archive")}>
      <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>{t("every_message_you_sent_to_support_and_th")}</p>
      {failed && <Notice>{t("couldn_t_load_your_archive_please_try_ag")}</Notice>}
      {!failed && rows === null && <Loading />}
      {rows && rows.length === 0 && <p className="soft">{t("no_messages_yet_anything_you_send_to_sup")}</p>}
      {rows?.map((row) => {
        const byAssistant = row.replied_by === "assistant";
        return (
          <div key={row.id} className="card pad" style={{ marginBottom: 12, borderColor: "var(--gold-border)" }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--gold)", marginBottom: 4 }}>{t("you_and_date", prettyDate(row.created_at))}</div>
            <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{row.message}</p>
            <div style={{ height: 1, background: "var(--gold-border)", opacity: 0.35, margin: "10px 0" }} />
            {row.reply ? (
              <>
                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--gold)", marginBottom: 4 }}>
                  {byAssistant ? "Bea · Bingg Bongg Assistant" : "Bingg Bongg Support"}{row.replied_at ? ` · ${prettyDate(row.replied_at)}` : ""}
                </div>
                <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{row.reply}</p>
                {byAssistant && row.needs_human && <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>{t("a_bingg_bongg_team_member_will_follow_up")}</p>}
              </>
            ) : (
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t("waiting_for_a_reply_from_the_bingg_bongg")}</p>
            )}
          </div>
        );
      })}
    </Page>
  );
}

// ---- Legal pages (Terms of Use, Privacy Policy) ---------------------------------------------
// Content comes from the admin panel, so an edit there shows here immediately with no web
// deploy. Same single source the phone apps read.
function LegalPage({ title, endpoint }: { title: string; endpoint: string }) {
  const { t } = useT();
  const [html, setHtml] = useState<string | null>(null);
  const [updated, setUpdated] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setHtml(null);
    setFailed(false);
    (async () => {
      try {
        const res = await post<{ content?: string; updated_at?: string }>(endpoint);
        if (cancelled) return;
        setHtml(res.data?.content ?? "");
        setUpdated(res.data?.updated_at ?? "");
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, [endpoint]);

  return (
    <Page title={title}>
      <div className="card pad">
        {failed ? (
          <p className="muted" style={{ margin: 0 }}>{t("could_not_load_the_page", title)}</p>
        ) : html === null ? (
          <p className="muted" style={{ margin: 0 }}>{t("imagePickerLoading")}</p>
        ) : html.trim() === "" ? (
          <p className="muted" style={{ margin: 0 }}>{t("page_not_published_yet", title)}</p>
        ) : (
          <>
            {updated && (
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
                {t("last_updated", new Date(updated).toLocaleDateString())}
              </p>
            )}
            <div className="terms-content" dangerouslySetInnerHTML={{ __html: html }} />
          </>
        )}
      </div>
    </Page>
  );
}

export function TermsOfUsePage() {
  const { t } = useT();
  return <LegalPage title={t("terms_of_use")} endpoint="fetchTermsOfUse" />;
}

export function PrivacyPolicyPage() {
  const { t } = useT();
  return <LegalPage title={t("privacy_policy")} endpoint="fetchPrivacyPolicy" />;
}

export function ContactUsPage() {
  const { t } = useT();
  return <LegalPage title={t("contact_us")} endpoint="fetchContactUs" />;
}

/** The Safety Center (2026-11-06): community rules, age rules, moderation, report and block. */
export function SafetyCenterPage() {
  const { t } = useT();
  return <LegalPage title={t("safety_center")} endpoint="fetchSafetyCenter" />;
}

export function AboutUsPage() {
  const { t } = useT();
  return <LegalPage title={t("about_us")} endpoint="fetchAboutUs" />;
}

export function FaqPage() {
  const { t } = useT();
  return <LegalPage title={t("faq")} endpoint="fetchFaq" />;
}

/** Steve, 2026-09-30: "Create a link in setting called 'App Features Explainer' — And we should
 *  explain every feature that we offer and how it works exactly." Admin-editable like the pages
 *  above, so it keeps up with the features with no redeploy. */
export function AppFeaturesPage() {
  const { t } = useT();
  return <LegalPage title={t("app_features_explainer")} endpoint="fetchAppFeatures" />;
}

// ---- Delete account -------------------------------------------------------------------------
export function DeleteAccountPage() {
  const { t, tn } = useT();
  const { user, isLoggedIn, signOut } = useSession();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { setToast, el } = useToast();
  if (!isLoggedIn || !user) return <NeedLogin />;
  async function del() {
    if (!user) return;
    if (!window.confirm("Delete your Bingg Bongg account for good? This cannot be undone.")) return;
    setBusy(true);
    try {
      const r = await post("deleteMyAccount", { user_id: user.id });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_delete_the_account"));
      signOut(); navigate("/", { replace: true });
    } catch (e) { setToast((e as Error).message); setBusy(false); }
  }
  return (
    <Page title={t("delete_account")}>
      <div className="card pad">
        <p className="soft" style={{ marginTop: 0 }}>{t("this_permanently_deletes_your_profile_vi")}</p>
        <label className="soft" style={{ fontSize: 13 }}>{tn("type_word_to_confirm", <b>{t("delete_confirm_word")}</b>)}</label>
        <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} style={{ width: "100%", margin: "6px 0 12px" }} />
        <button className="btn" style={{ borderColor: "var(--red)", color: "var(--red)" }} disabled={typed !== t("delete_confirm_word") || busy} onClick={del}>{t("delete_my_account")}</button>
      </div>
      {el}
    </Page>
  );
}


// ---- My Virtual Battle Look (Steve, 2026-09-27) -------------------------------------------
// The photo or short looping video shown on my card when a host puts me in a Virtual Battle and
// I'm not live. Profile photo is used until one is uploaded.
interface VirtualLook { virtual_media_url?: string | null; virtual_media_type?: string | null }
export function VirtualLookPage() {
  const { t } = useT();
  const { user, refresh } = useSession();
  const [look, setLook] = useState<VirtualLook>({ virtual_media_url: (user as (UserSummary & VirtualLook) | null)?.virtual_media_url, virtual_media_type: (user as (UserSummary & VirtualLook) | null)?.virtual_media_type });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  if (!user) return <NeedLogin />;

  async function upload(file: File) {
    if (file.type.startsWith("video/") && file.size > 60 * 1024 * 1024) { setNote("Videos must be under 60 MB — a short looping clip works best."); return; }
    setBusy(true); setNote("Uploading…");
    try {
      const form = new FormData();
      form.append("my_user_id", String(user!.id));
      form.append("media", file);
      const res = await fetch(API_BASE + "saveVirtualBattleLook", { method: "POST", headers: currentAuthHeaders(), body: form });
      const body = await res.json() as { status?: boolean; message?: string; data?: VirtualLook };
      if (!body.status) throw new Error(body.message ?? tt("couldn_t_upload_that"));
      setLook(body.data ?? {});
      setNote("Saved — this is your virtual battle look.");
      refresh();
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true);
    try {
      const res = await post("removeVirtualBattleLook", { my_user_id: user!.id });
      if (!res.status) throw new Error(res.message ?? tt("couldn_t_do_that_right_now"));
      setLook({}); setNote("Removed — your profile photo will be used."); refresh();
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  }
  const url = look.virtual_media_url || "";
  return (
    <Page title={t("my_virtual_battle_look")}>
      <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>{t("when_a_host_puts_you_in_a_virtual_battle")}</p>
      <div className="card pad" style={{ display: "grid", gap: 12, justifyItems: "center", borderColor: "var(--gold-border)" }}>
        {url && look.virtual_media_type === "video"
          ? <video src={url} muted loop autoPlay playsInline style={{ width: 220, height: 220, objectFit: "cover", borderRadius: 14, border: "2px solid var(--gold-border)" }} />
          : <img src={url || mediaUrl(user.profile_image)} alt="" style={{ width: 220, height: 220, objectFit: "cover", borderRadius: 14, border: "2px solid var(--gold-border)", background: "#000" }} />}
        <div style={{ color: "var(--gold)", fontWeight: 800, fontSize: 13 }}>{note || (url ? (look.virtual_media_type === "video" ? "Your looping video" : "Your photo") : "Using your profile photo")}</div>
        <label className="btn" style={{ background: "var(--gold-border)", color: "#000", borderColor: "#000", cursor: "pointer" }}>
          {busy ? "Working…" : "Choose a photo or video"}
          <input type="file" accept="image/*,video/*" style={{ display: "none" }} disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
        </label>
        <button className="btn ghost" disabled={busy} onClick={remove}>{t("remove_and_use_my_profile_photo")}</button>
      </div>
    </Page>
  );
}


// ---- My Virtual Battles (Steve, 2026-09-27: "where does the judge see who battled with him
// and how many gift he got and from who?") — every battle I was in; a row opens its gift record.
export function MyVirtualBattlesPage() {
  const { t, tn } = useT();
  const { user } = useSession();
  const [battles, setBattles] = useState<VirtualBattleData[] | null>(null);
  const [record, setRecord] = useState<VirtualGiftRecord | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => { if (user) fetchMyVirtualBattles(user.id).then(setBattles).catch(() => setBattles([])); }, [user]);
  if (!user) return <NeedLogin />;
  const myId = user.id;
  return (
    <Page title={t("my_virtual_battles")}>
      <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>{t("every_virtual_battle_you_were_in_open_on")}</p>
      {note && <Notice>{note}</Notice>}
      {battles === null && <Loading />}
      {battles && battles.length === 0 && <p className="soft">{t("no_virtual_battles_yet")}</p>}
      {battles?.map((b) => {
        const me = b.participants.find((p) => p.user_id === myId);
        const others = b.participants.filter((p) => p.user_id !== myId).map((p) => personName(p)).join(", ");
        const winner = b.participants.find((p) => p.user_id === b.winner_user_id);
        const outcome = b.status !== "completed" ? "In progress" : b.winner_user_id === null ? "Tie" : b.winner_user_id === myId ? "🏆 You won" : `${winner ? personName(winner) : "Someone"} won`;
        return (
          <button key={b.virtual_battle_id} className="card pad" style={{ width: "100%", textAlign: "left", marginBottom: 10, borderColor: "var(--gold-border)", cursor: "pointer" }}
            onClick={() => fetchVirtualGiftRecord(myId, b.virtual_battle_id).then(setRecord).catch((e) => setNote((e as Error).message))}>
            <div className="row" style={{ justifyContent: "space-between", fontSize: 12, color: "var(--gold)", fontWeight: 800 }}>
              <span>{b.started_at ? new Date(b.started_at).toLocaleString() : ""}</span><span>{outcome}</span>
            </div>
            <div style={{ marginTop: 4 }}>{tn("with_people", <b>{others || "—"}</b>)}</div>
            <div className="muted" style={{ fontSize: 13 }}>{t("you_received_n_coins", (me?.current_score ?? 0).toLocaleString())}</div>
          </button>
        );
      })}
      {record && (
        <VirtualGiftRecordOverlay record={record} myUserId={myId} onClose={() => setRecord(null)}
          onThank={async (to, message) => { try { setNote(await sendVirtualThankYou(myId, record.battle.virtual_battle_id, to, message)); } catch (e) { setNote((e as Error).message); } }} />
      )}
    </Page>
  );
}

// ---- To Do List --------------------------------------------------------------------------
//
// Steve, 2026-10-19: "In settings. Add a notepad for everyone. Call it 'To Do List' they can
// edit the text."
//
// The same list as the phones — ToDoListController, one row per member — so somebody who writes
// a note on their phone finds it here. Two rules, both the same as the apps':
//
//  - It saves when they leave the box as well as on Save, because a notepad that loses what you
//    typed is not a notepad.
//  - Nothing is posted until the fetch has answered. An empty box that has not been filled in
//    yet would otherwise wipe a list written on a phone.
export function ToDoListPage() {
  const { t } = useT();
  const { user, isLoggedIn } = useSession();
  const [body, setBody] = useState("");
  const [savedBody, setSavedBody] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState("");
  // user?.id, never `user` — the session object is replaced on every balance refresh, and an
  // effect keyed on the object would re-fetch and stamp on what they are typing.
  const userId = user?.id ?? 0;

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    post<{ body?: string }>("fetchMyToDoList", { my_user_id: userId })
      .then((r) => {
        if (!alive) return;
        const fetched = r.data?.body ?? "";
        setSavedBody(fetched);
        // Whatever they have already typed wins over a late response.
        setBody((current) => (current === "" ? fetched : current));
      })
      .catch(() => { if (alive) setError(tt("couldn_t_load_your_to_do_list")); });
    return () => { alive = false; };
  }, [userId]);

  const save = useCallback(async () => {
    if (!userId || savedBody === null || body === savedBody) return;
    setBusy(true);
    setError("");
    try {
      const r = await post("saveMyToDoList", { my_user_id: userId, body });
      if (!r.status) throw new Error(r.message ?? tt("couldn_t_save"));
      setSavedBody(body);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [body, savedBody, userId]);

  if (!isLoggedIn) return <NeedLogin />;

  return (
    <Page title={t("to_do_list")}>
      {error && <Notice error>{error}</Notice>}
      <div className="card pad">
        <textarea
          className="input"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onBlur={() => void save()}
          placeholder={t("to_do_list_hint")}
          rows={18}
          style={{ width: "100%", resize: "vertical", lineHeight: 1.5 }}
        />
        <div className="row" style={{ marginTop: 10, alignItems: "center" }}>
          <button className="btn" disabled={busy || savedBody === null || body === savedBody}
                  onClick={() => void save()}>{t("save")}</button>
          <span className="spacer" />
          {justSaved && <span className="muted" style={{ fontSize: 13 }}>{t("to_do_list_saved")}</span>}
        </div>
      </div>
    </Page>
  );
}
