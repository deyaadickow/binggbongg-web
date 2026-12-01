import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { displayName, mediaUrl, post, type Post, type Sound, type UserSummary } from "../lib/api";
import {
  clearRecentSearches, hashtagPath, recentSearches, rememberSearch, searchAll, searchPostsList, searchUsersList,
  videosLabel, type SearchAll,
} from "../lib/finding";
import { useSession } from "../lib/session";
import { Avatar, Loading, Notice, UserRow, seesPresence } from "../components/Common";
import { PostCard } from "../components/PostCard";
import { useT } from "../lib/i18n";
import { PageTitle } from "../components/PageTitle";
import { requireVerified } from "../lib/verifyEmail";

/** Steve, 2026-11-30: the line(s) a member can send from the Online Now list. He will say what
 *  else goes in here — add it to this list. */
const QUICK_LINES = ["online_line_battle", "online_line_chat", "online_line_chess", "online_line_wordsearch", "online_line_custom"] as const;
/** The server's name for each line (OnlineLines::KEYS). */
const LINE_KEY: Record<(typeof QUICK_LINES)[number], string> = {
  online_line_battle: "battle", online_line_chat: "chat", online_line_chess: "chess", online_line_wordsearch: "wordsearch",
  // Steve, 2026-11-30: "add a note so they can add their own message to send".
  online_line_custom: "custom",
};
interface CountryOpt { name: string; flag: string; members: number; online: number; live: number }

export function SearchPage() {
  const { t } = useT();
  const { user } = useSession();
  const [params] = useSearchParams();
  const [keyword, setKeyword] = useState(() => params.get("q") ?? "");
  // Steve, 2026-11-08: "Between Live and Videos please add 'Online Now' and add whoever is
  // online in a row, Avatar, Name and Message." It is still what an empty search shows.
  // Finding videos (Steve, 2026-11-16): one search with Top | Videos | People | Sounds | Hashtags.
  type Tab = "online" | "top" | "videos" | "people" | "sounds" | "hashtags";
  const [tab, setTab] = useState<Tab>(() => (params.get("q") ? "top" : "online"));
  // The sidebar's search box (Steve, 2026-11-21) opens /search?q=… — also while this page is open.
  const qParam = params.get("q") ?? "";
  useEffect(() => {
    if (!qParam) return;
    setKeyword(qParam);
    setTab("top");
  }, [qParam]);
  const [online, setOnline] = useState<UserSummary[] | null>(null);
  // Steve, 2026-11-08 redesign: "Online Now" + All Members / Friends / Following / Followers.
  const [scope, setScope] = useState<"all" | "friends" | "following" | "followers">("all");
  // Steve, 2026-11-30: "Online" (green dot) and "Live" (red dot) above the 4 boxes, plus a
  // country picker — live members on top, online below. /search?show=live opens on Live (the
  // Members box on the Bingg Bongg Information page links here).
  const [show, setShow] = useState<"online" | "live">(() => (params.get("show") === "live" ? "live" : "online"));
  const showParam = params.get("show");
  useEffect(() => {
    if (showParam === "live" || showParam === "online") { setShow(showParam); setTab("online"); setOnline(null); }
  }, [showParam]);
  const [country, setCountry] = useState("");
  const sees = seesPresence(user);
  const [countries, setCountries] = useState<CountryOpt[]>([]);
  const [countryOpen, setCountryOpen] = useState(false);
  // How many are online in each group — a green dot on that box when > 0 (Steve, 2026-11-08).
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    const load = () => {
      post<UserSummary[]>("fetchOnlineNowMembers", { search: "", scope: "all", with_countries: 1, ...(user ? { user_id: user.id } : {}) })
        .then((r) => {
          const x = r as unknown as { counts?: Record<string, number>; countries?: CountryOpt[]; country?: string };
          if (alive && x.counts) setCounts(x.counts);
          // Everyone but TheGoodJudge starts on their own country (Steve, 2026-12-01).
          if (alive && !seesPresence(user) && x.country) setCountry((c) => c || x.country || "");
          if (alive && Array.isArray(x.countries)) setCountries(x.countries);
        })
        .catch(() => {});
    };
    load();
    const every = setInterval(load, 30000);
    return () => { alive = false; clearInterval(every); };
  }, [user?.id]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [all, setAll] = useState<SearchAll | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState("");
  const [recent, setRecent] = useState<string[]>(() => recentSearches());
  const lastSaved = useRef("");
  const runId = useRef(0);

  // Everyone live or active in the last 15 minutes, narrowed by what's typed; every 30 s while
  // the tab is open.
  useEffect(() => {
    if (tab !== "online") return;
    let alive = true;
    const load = () => {
      post<UserSummary[]>("fetchOnlineNowMembers", { search: keyword.trim(), scope, show, ...(country ? { country } : {}), ...(user ? { user_id: user.id } : {}) })
        .then((r) => { if (alive) setOnline(r.data ?? []); })
        .catch(() => { if (alive) setOnline((o) => o ?? []); });
    };
    const first = setTimeout(load, 350);
    const every = setInterval(load, 30000);
    return () => { alive = false; clearTimeout(first); clearInterval(every); };
  }, [tab, keyword, scope, show, country, user?.id]);

  // Steve, 2026-11-30: "add all members in every country" — a picked country can list ~1,800
  // members, so rows are drawn 100 at a time and the next 100 come in as you near the bottom.
  const [shown, setShown] = useState(100);
  const moreRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { setShown(100); }, [keyword, scope, show, country]);
  useEffect(() => {
    const el = moreRef.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setShown((n) => n + 100); }, { rootMargin: "1200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [online, shown]);

  /** One search across everything. searchAll fills Top / Sounds / Hashtags; the Videos and People
   *  tabs use the full searchPosts / searchUser lists. If searchAll is not on the server yet, Top
   *  is built from those two. */
  async function search(raw: string) {
    const q = raw.trim();
    if (!q) return;
    const mine = ++runId.current;
    setLoading(true);
    setError(null);
    try {
      const me = user?.id ?? null;
      const [a, p, u] = await Promise.all([
        searchAll(q, me).catch(() => null),
        searchPostsList(q, me).catch(() => [] as Post[]),
        searchUsersList(q, me).catch(() => [] as UserSummary[]),
      ]);
      if (mine !== runId.current) return;
      setPosts(p);
      setUsers(u);
      setAll(a ?? {
        videos: p.slice(0, 12).map((x) => ({ id: x.id, thumbnail: x.thumbnail, description: x.description, views: x.views, likes: x.likes, user: x.user ?? null })),
        people: u.slice(0, 10), sounds: [], hashtags: [],
      });
      setSearched(q);
      // Kept on this device. While typing, "ca" then "cat" is one search, not two.
      if (q.length >= 2) {
        const prev = lastSaved.current;
        if (prev && (q.toLowerCase().startsWith(prev.toLowerCase()) || prev.toLowerCase().startsWith(q.toLowerCase()))) {
          try { localStorage.setItem("bb.recentSearches", JSON.stringify(recentSearches().filter((x) => x !== prev))); } catch { /* private mode */ }
        }
        lastSaved.current = q;
        setRecent(rememberSearch(q));
      }
    } catch (err) {
      if (mine === runId.current) setError((err as Error).message);
    } finally {
      if (mine === runId.current) setLoading(false);
    }
  }

  // As you type, ~350 ms after the last key.
  useEffect(() => {
    const q = keyword.trim();
    if (!q) { runId.current++; setLoading(false); setSearched(""); setAll(null); return; }
    const timer = window.setTimeout(() => { void search(q); }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, user?.id]);

  function onType(v: string) {
    setKeyword(v);
    if (v.trim() && tab === "online") setTab("top");
  }

  function run(e?: React.FormEvent) {
    e?.preventDefault();
    const q = keyword.trim();
    if (!q) return;
    if (tab === "online") setTab("top");
    lastSaved.current = "";
    void search(q);
  }

  function pickRecent(q: string) {
    lastSaved.current = "";
    setKeyword(q);
    setTab("top");
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "top", label: t("fnd_top") },
    { key: "videos", label: t("fnd_videos") },
    { key: "people", label: t("fnd_people") },
    { key: "sounds", label: t("fnd_sounds") },
    { key: "hashtags", label: t("fnd_hashtags") },
  ];
  const q = keyword.trim();
  const ready = !!q && searched.toLowerCase() === q.toLowerCase();
  const nothing = <p className="muted">{t("fnd_no_results", q)}</p>;

  const seeAll = (to: Tab) => (
    <button type="button" className="btn small ghost" onClick={() => setTab(to)} style={{ color: "var(--gold)", borderColor: "var(--gold-border)" }}>
      {t("fnd_see_all")} ›
    </button>
  );
  const head = (title: string, to: Tab, show: boolean) => (
    <div className="row" style={{ margin: "16px 0 8px" }}>
      <b style={{ color: "var(--gold)", fontSize: 17 }}>{title}</b>
      <span className="spacer" />
      {show && seeAll(to)}
    </div>
  );
  const soundRow = (s: Sound) => (
    <Link key={s.id} to={`/sound/${s.id}`} className="card fnd-list-row">
      <div style={{ width: 48, height: 48, borderRadius: 8, border: "1.5px solid var(--gold-border)", background: "#000", overflow: "hidden", flex: "none",
        display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gold)", fontSize: 22 }}>
        {s.image ? <img src={mediaUrl(s.image)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { e.currentTarget.style.display = "none"; }} /> : "♪"}
      </div>
      <div className="grow">
        <div className="fnd-ellip" style={{ color: "var(--gold)", fontWeight: 800 }}>♪ {s.title || "Sound"}</div>
        <div className="fnd-ellip muted" style={{ fontSize: 13 }}>{[s.singer, s.video_count != null ? videosLabel(s.video_count) : ""].filter(Boolean).join(" · ")}</div>
      </div>
      <span style={{ color: "var(--gold)", fontWeight: 800 }}>›</span>
    </Link>
  );
  const tagRow = (h: { id: number; hashtag: string; video_count?: number }) => (
    <Link key={h.id + h.hashtag} to={hashtagPath(h.hashtag)} className="card fnd-list-row">
      <div style={{ width: 40, height: 40, borderRadius: "50%", border: "1.5px solid var(--gold-border)", background: "#000", flex: "none",
        display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gold)", fontWeight: 800, fontSize: 20 }}>#</div>
      <div className="grow">
        <div className="fnd-ellip" style={{ color: "var(--gold)", fontWeight: 800 }}>#{h.hashtag.replace(/^#/, "")}</div>
        {h.video_count != null && <div className="muted" style={{ fontSize: 13 }}>{videosLabel(h.video_count)}</div>}
      </div>
      <span style={{ color: "var(--gold)", fontWeight: 800 }}>›</span>
    </Link>
  );
  const videoTile = (v: SearchAll["videos"][number]) => (
    <Link key={v.id} to={`/video/${v.id}`} style={{ display: "block", position: "relative", aspectRatio: "9 / 13", borderRadius: 10, overflow: "hidden",
      border: "1px solid var(--gold-border)", background: "#111" }}>
      {v.thumbnail && <img src={mediaUrl(v.thumbnail)} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      <span style={{ position: "absolute", left: 6, bottom: 4, right: 6, color: "#fff", fontSize: 12, fontWeight: 700, textShadow: "0 1px 3px #000" }} className="fnd-ellip">
        👁 {v.views ?? 0}
      </span>
    </Link>
  );

  return (
    <div className="page">
      <PageTitle>{t("search")}</PageTitle>
      <form onSubmit={run} className="row" style={{ marginBottom: 14 }}>
        <input className="input" type="search" placeholder={t("fnd_search_placeholder")} aria-label={t("search")} value={keyword}
          onChange={(e) => onType(e.target.value)} style={{ minWidth: 0 }} />
        <button className="btn" type="submit">{t("search")}</button>
      </form>
      <button type="button" className="online-country" aria-haspopup="dialog" aria-label={t("online_country_pick")}
        onClick={() => setCountryOpen(true)}>
        <span>{country ? `${countries.find((c) => c.name === country)?.flag ?? ""} ${country}`.trim() : `🌍 ${t(sees ? "online_country_all" : "online_country_pick")}`}</span>
        <span aria-hidden className="online-drop-caret">▾</span>
      </button>
      {countryOpen && (
        // Black and gold (Steve, 2026-11-30: "Design this page as well").
        <div className="ol-prompt-back" role="dialog" aria-modal="true" aria-label={t("online_country_pick")} onClick={() => setCountryOpen(false)}>
          <div className="ol-country-card" onClick={(e) => e.stopPropagation()}>
            <div className="ol-country-title">✦ {t("online_country_pick")} ✦</div>
            <div className="ol-country-list">
              {[...(sees ? [{ name: "", flag: "🌍", members: 0, online: 0, live: 0 }] : []), ...countries].map((c) => (
                <button key={c.name || "_all"} type="button" className={"ol-country-row" + (c.name === country ? " on" : "")}
                  onClick={() => { setCountry(c.name); setOnline(null); setTab("online"); setCountryOpen(false); }}>
                  <span>{c.flag} {c.name || t("online_country_all")}</span>
                  {sees && <span className="ol-country-n">{c.live ? `🔴 ${c.live} ` : ""}{c.online ? `🟢 ${c.online}` : ""}</span>}
                </button>
              ))}
            </div>
            <button type="button" className="ol-country-cancel" onClick={() => setCountryOpen(false)}>{t("cancel")}</button>
          </div>
        </div>
      )}
      <div className="tabs fnd-search-tabs" role="tablist">
        {tabs.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} className={tab === x.key ? "active" : ""} onClick={() => setTab(x.key)}>{x.label}</button>
        ))}
      </div>
      <div className="tabs search-uniform" style={{ marginBottom: 14 }}>
        {(["all", "friends", "following", "followers"] as const).map((s) => (
          <button key={s} className={tab === "online" && scope === s ? "active" : ""}
            onClick={() => { setScope(s); setOnline(null); setTab("online"); }}>
            {sees && (counts[s] ?? 0) > 0 && <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "#2ECC40", border: "1.5px solid #000", marginRight: 5, verticalAlign: "middle" }} />}
            {t(s === "all" ? "online_all_members" : s === "friends" ? "online_friends" : s === "following" ? "online_following" : "online_followers")}
          </button>
        ))}
      </div>
      {/* Steve, 2026-12-01: order = search, country, tabs, member filters, then Online / Live (bigger, bigger numbers) */}
      {sees && <div className="online-live-row">
        {(["online", "live"] as const).map((k) => (
          <button key={k} type="button" className={"online-live-btn" + (tab === "online" && show === k ? " active" : "")}
            onClick={() => { setShow(k); setOnline(null); setTab("online"); }}>
            <span className="online-live-dot" style={{ background: k === "live" ? "#FF2D2D" : "#2ECC40" }} />
            {k === "live" ? t("online_live") : t("online_dot")}
            {(k === "live" ? counts.live : counts.all) ? <span className="online-live-n">{k === "live" ? counts.live : counts.all}</span> : null}
          </button>
        ))}
      </div>}
      {error && <Notice error>{error}</Notice>}
      {tab === "online" ? (
        online === null ? <Loading /> : (
          <div style={{ display: "grid", gap: 10 }}>
            {online.slice(0, shown).map((u) => <OnlineRow key={u.id} u={u} />)}
            {online.length > shown && <div ref={moreRef} style={{ height: 1 }} />}
            {online.length === 0 && <p className="muted">{t(country ? "online_country_empty" : show === "live" ? "online_nobody_live" : "online_now_empty")}</p>}
          </div>
        )
      ) : !q ? (
        // Nothing typed: the recent searches kept on this device.
        recent.length > 0 ? (
          <div>
            <div className="row" style={{ marginBottom: 8 }}>
              <b style={{ color: "var(--gold)" }}>{t("fnd_recent")}</b>
              <span className="spacer" />
              <button type="button" className="btn small ghost" onClick={() => { clearRecentSearches(); setRecent([]); }}
                style={{ color: "var(--gold)", borderColor: "var(--gold-border)" }}>{t("fnd_clear")}</button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {recent.map((r) => (
                <button key={r} type="button" className="fnd-chip" style={{ paddingRight: 14, cursor: "pointer" }} onClick={() => pickRecent(r)}>
                  <span>🕘 {r}</span>
                </button>
              ))}
            </div>
          </div>
        ) : <p className="muted">{t("fnd_type_to_search")}</p>
      ) : !ready || (loading && !all) ? <Loading text="Searching…" /> : tab === "top" ? (
        <div data-testid="search-top">
          {all && (all.videos.length + all.people.length + all.sounds.length + all.hashtags.length) === 0 && nothing}
          {all && all.videos.length > 0 && (
            <>
              {head(t("fnd_videos"), "videos", true)}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 8 }}>{all.videos.slice(0, 6).map(videoTile)}</div>
            </>
          )}
          {all && all.people.length > 0 && (
            <>
              {head(t("fnd_people"), "people", true)}
              <div style={{ display: "grid", gap: 10 }}>{all.people.slice(0, 3).map((u) => <UserRow key={u.id} user={u} />)}</div>
            </>
          )}
          {all && all.sounds.length > 0 && (
            <>
              {head(t("fnd_sounds"), "sounds", all.sounds.length > 3)}
              {all.sounds.slice(0, 3).map(soundRow)}
            </>
          )}
          {all && all.hashtags.length > 0 && (
            <>
              {head(t("fnd_hashtags"), "hashtags", all.hashtags.length > 4)}
              {all.hashtags.slice(0, 4).map(tagRow)}
            </>
          )}
        </div>
      ) : tab === "people" ? (
        <div style={{ display: "grid", gap: 10 }}>
          {users.map((u) => <UserRow key={u.id} user={u} />)}
          {users.length === 0 && <p className="muted">{t("no_members_match")}</p>}
        </div>
      ) : tab === "videos" ? (
        <>
          <div className="grid">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
          {posts.length === 0 && <p className="muted">{t("no_videos_match")}</p>}
        </>
      ) : tab === "sounds" ? (
        <div>{(all?.sounds ?? []).map(soundRow)}{!(all?.sounds.length) && nothing}</div>
      ) : (
        <div>{(all?.hashtags ?? []).map(tagRow)}{!(all?.hashtags.length) && nothing}</div>
      )}
    </div>
  );
}

/** One member on the Online Now list (Steve, 2026-11-30): avatar (red dot = live, green = online),
 *  name, @username, country + flag; on the right a black-and-gold drop-down of lines and Send — no
 *  Message / Live buttons. Send goes to the server (sendOnlineLine), which puts the line in the normal
 *  chat AND pushes it to the member at once, in their language. */
function OnlineRow({ u }: { u: UserSummary }) {
  const { t } = useT();
  const { user } = useSession();
  // Steve, 2026-12-01: a member who turned off battle requests never gets "Do you wanna battle?".
  const lines = QUICK_LINES.filter((k) => !(k === "online_line_battle" && Number((u as { battle_asks_off?: number }).battle_asks_off) === 1));
  const [line, setLine] = useState<(typeof QUICK_LINES)[number]>(lines[0]);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const custom = line === "online_line_custom";
  const boxRef = useRef<HTMLDivElement>(null);
  const live = Number(u.is_live) === 1;
  const isOnline = seesPresence(user) && (live || Number((u as { is_online?: number }).is_online ?? 1) === 1);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  async function send() {
    if (state === "sending") return;
    if (!user) { window.location.href = "/login"; return; }
    if (!requireVerified()) return;
    if (custom && !note.trim()) { setState("error"); setMsg(t("online_note_hint")); return; }
    setState("sending"); setMsg("");
    try {
      const r = await post<unknown>("sendOnlineLine", { my_user_id: user.id, to_user_id: u.id, line: LINE_KEY[line], ...(custom ? { note: note.trim() } : {}) });
      if (!r.status) { setState("error"); setMsg(r.message || t("online_cant_send")); return; }
      if (custom) setNote("");
      setState("sent");
      window.setTimeout(() => setState("idle"), 3000);
    } catch (e) {
      setState("error"); setMsg((e as Error).message || t("online_cant_send"));
    }
  }
  return (
    <div className={"card online-row" + (open ? " open" : "")}>
      <Link to={`/profile/${u.id}`} className="row" style={{ flex: 1, minWidth: 0, color: "inherit", gap: 10 }}>
        <Avatar user={{ ...u, is_online: isOnline ? 1 : 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: "var(--gold)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName(u)}</div>
          <div style={{ fontSize: 13, color: "var(--gold)", opacity: 0.75, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>@{u.username ?? ""}</div>
          {u.country && <div style={{ fontSize: 13, color: "var(--gold)" }}>{u.country}{u.country_flag ? ` ${u.country_flag}` : ""}</div>}
        </div>
      </Link>
      <div className="online-send">
        <div className="online-drop-wrap" ref={boxRef}>
        <button type="button" className="online-drop" aria-haspopup="listbox" aria-expanded={open} aria-label={t("online_line_pick")}
          onClick={() => setOpen((o) => !o)}>
          <span>{t(line)}</span><span aria-hidden className="online-drop-caret">▾</span>
        </button>
        {open && (
          <div className="online-drop-list" role="listbox">
            {lines.map((k) => (
              <button key={k} type="button" role="option" aria-selected={k === line} className={k === line ? "on" : ""}
                onClick={() => { setLine(k); setOpen(false); }}>{t(k)}</button>
            ))}
          </div>
        )}
        </div>
        {custom && (
          <textarea className="online-note" rows={2} maxLength={200} placeholder={t("online_note_hint")} value={note}
            onChange={(e) => setNote(e.target.value)} aria-label={t("online_note_hint")} />
        )}
        <button type="button" className="btn small" disabled={state === "sending"} onClick={() => void send()}>
          {state === "sending" ? "…" : state === "sent" ? "✓ " + t("online_sent") : t("online_send")}
        </button>
        {state === "error" && msg && <div className="online-send-err">{msg}</div>}
      </div>
    </div>
  );
}
