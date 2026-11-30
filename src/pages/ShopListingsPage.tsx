// Bingg Bongg Shop — link listings (Steve, 2026-11-29). See lib/shopListings.ts. Three tabs: Shop (items of the
// member's country), My Items (status, days left, Renew, Delete) and Post an item. Phones open this page in their own
// signed-in web view (?country=&lang=). Text in English, Tagalog and Indonesian.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { mediaUrl } from "../lib/api";
import { useSession } from "../lib/session";
import { PageTitle } from "../components/PageTitle";
import { showGoldAlert } from "../components/GoldToast";
import {
  createShopListing, currencyFor, deleteShopListing, fetchMyShopListings, fetchShopListing, fetchShopListings,
  fetchShopListingSettings, formatItemPrice, inAppWebView, openCashDeposit, recordShopListingClick, renewShopListing, storeLogo, textHasLink, videoSeconds,
  type ShopListing, type ShopListingSettings,
} from "../lib/shopListings";

type L = "en" | "tl" | "id";
const usd = (n: number) => "$" + n.toFixed(2);
const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");

const TX: Record<L, {
  title: string; tabShop: string; tabMine: string; tabPost: string; all: string; search: string; empty: string; closed: string;
  hostNote: (store: string) => string; buyOn: (store: string) => string; by: string; buyNow: string; back: string; notFound: string;
  special: (perDay: string, days: number, total: string) => string; normal: (perDay: string, days: number, total: string) => string;
  postLead: string; store: string; link: string; linkHelp: string; itemTitle: string; desc: string; price: string; video: string; videoHelp: (s: number) => string;
  photos: (n: number) => string; pay: (total: string) => string; cash: (b: string) => string; addMoney: string; addOnWeb: string; locked: string; uploading: string;
  needVideo: string; needPhoto: string; needLink: string; noLinks: string; tooLong: (s: number) => string; signIn: string;
  status: Record<string, string>; daysLeft: (n: number) => string; ends: (d: string) => string; renew: (total: string) => string; renewNote: (days: number, perDay: string) => string;
  del: string; delConfirm: string; views: string; taps: string; specialPlan: string; noItems: string; postFirst: string; close: string; rules: string[];
}> = {
  en: {
    title: "Bingg Bongg Shop", tabShop: "Shop", tabMine: "My Items", tabPost: "Post an item", all: "All", search: "Search the shop",
    empty: "No items here yet.", closed: "Bingg Bongg Shop is not open yet.",
    hostNote: (s) => `You buy on ${s}. Bingg Bongg only shows the item — the seller and ${s} handle the sale and delivery.`,
    buyOn: (s) => `Buy on ${s}`, by: "Sold by", buyNow: "Buy Now", back: "Back to the shop", notFound: "This item is not in the shop anymore.",
    special: (p, d, t) => `Launch promotion: ${p} a day. Pay for ${d} days up front — only ${t} per item.`,
    normal: (p, d, t) => `${p} a day — ${d} days for ${t} per item, paid up front.`,
    postLead: "Show your product to Bingg Bongg members with a video and photos. Shoppers tap your link and buy on the store you sell on.",
    store: "Paste your product link next to the store you sell it on", link: "Your product link", linkHelp: "Open the product in the store app, tap Share, copy the link and paste it next to that store. Only links to these stores are allowed.",
    itemTitle: "Item name", desc: "Description", price: "Price (optional)", video: "Video", videoHelp: (s) => `Up to ${s} seconds.`,
    photos: (n) => `Photos (1 to ${n})`, pay: (t) => `Pay ${t} and post`, cash: (b) => `Your Cash Account: ${b}`, addMoney: "Add money", addOnWeb: "Add money to your Cash Account on binggbongg.com",
    locked: "Special items can not be changed after you post them. Check everything first.", uploading: "Uploading…",
    needVideo: "Please add a video.", needPhoto: "Please add at least one photo.", needLink: "Paste your product link next to the store you sell it on.", noLinks: "Please take the link out. Only your product link is allowed, in the box next to the store logo.", tooLong: (s) => `The video is longer than ${s} seconds. Please trim it.`,
    signIn: "Sign in to post items.",
    status: { active: "Live", pending_review: "Being checked", expired: "Ran out", rejected: "Not approved", removed: "Removed" },
    daysLeft: (n) => `${n} day${n === 1 ? "" : "s"} left`, ends: (d) => `Ends ${d}`, renew: (t) => `Renew for ${t}`,
    renewNote: (d, p) => `Renew = ${d} more days at ${p} a day. You can renew in the last 3 days or after it runs out. Nothing renews by itself.`,
    del: "Delete", delConfirm: "Delete this item? There is no refund.", views: "views", taps: "taps on your link", specialPlan: "Launch promotion",
    noItems: "You have no items yet.", postFirst: "Post your first item", close: "Close",
    rules: ["Only real products you sell, linked to the store you sell them on.", "No adult, violent, fake or copied-brand products.", "Every video and photo is checked. If an item is not approved, your money goes back to your Cash Account.", "Bingg Bongg is not the seller. Payment, delivery and returns happen on the store."],
  },
  tl: {
    title: "Bingg Bongg Shop", tabShop: "Shop", tabMine: "Mga Item Ko", tabPost: "Mag-post ng item", all: "Lahat", search: "Maghanap sa shop",
    empty: "Wala pang item dito.", closed: "Hindi pa bukas ang Bingg Bongg Shop.",
    hostNote: (s) => `Sa ${s} ka bibili. Ipinapakita lang ng Bingg Bongg ang item — ang seller at ang ${s} ang bahala sa bentahan at delivery.`,
    buyOn: (s) => `Bilhin sa ${s}`, by: "Ibinebenta ni", buyNow: "Bilhin Ngayon", back: "Bumalik sa shop", notFound: "Wala na sa shop ang item na ito.",
    special: (p, d, t) => `Promo sa launch: ${p} kada araw. ${d} araw lang ang babayaran muna — ${t} lang bawat item.`,
    normal: (p, d, t) => `${p} kada araw — ${d} araw sa halagang ${t} bawat item, bayad muna.`,
    postLead: "Ipakita ang produkto mo sa mga miyembro ng Bingg Bongg gamit ang video at mga litrato. Pipindutin ng mamimili ang link mo at bibili sa store kung saan ka nagbebenta.",
    store: "I-paste ang product link mo sa tabi ng store kung saan mo ito ibinebenta", link: "Ang product link mo", linkHelp: "Buksan ang produkto sa store app, pindutin ang Share, kopyahin ang link at i-paste sa tabi ng store na iyon. Link lang ng mga store na ito ang puwede.",
    itemTitle: "Pangalan ng item", desc: "Paglalarawan", price: "Presyo (opsyonal)", video: "Video", videoHelp: (s) => `Hanggang ${s} segundo.`,
    photos: (n) => `Mga litrato (1 hanggang ${n})`, pay: (t) => `Magbayad ng ${t} at i-post`, cash: (b) => `Ang Cash Account mo: ${b}`, addMoney: "Magdagdag ng pera", addOnWeb: "Magdagdag ng pera sa Cash Account mo sa binggbongg.com",
    locked: "Hindi na mababago ang special item pagkatapos i-post. Suriin muna ang lahat.", uploading: "Ina-upload…",
    needVideo: "Maglagay ng video.", needPhoto: "Maglagay ng kahit isang litrato.", needLink: "I-paste ang product link mo sa tabi ng store kung saan mo ito ibinebenta.", noLinks: "Pakitanggal ang link. Ang product link mo lang ang puwede, sa kahon sa tabi ng logo ng store.", tooLong: (s) => `Mas mahaba sa ${s} segundo ang video. Paikliin muna.`,
    signIn: "Mag-sign in para mag-post ng item.",
    status: { active: "Live", pending_review: "Sinusuri", expired: "Tapos na", rejected: "Hindi naaprubahan", removed: "Tinanggal" },
    daysLeft: (n) => `${n} araw na lang`, ends: (d) => `Hanggang ${d}`, renew: (t) => `I-renew sa ${t}`,
    renewNote: (d, p) => `I-renew = ${d} pang araw sa ${p} kada araw. Puwedeng i-renew sa huling 3 araw o pagkatapos nito. Walang kusang nire-renew.`,
    del: "Burahin", delConfirm: "Burahin ang item na ito? Walang refund.", views: "views", taps: "pindot sa link mo", specialPlan: "Launch special",
    noItems: "Wala ka pang item.", postFirst: "I-post ang una mong item", close: "Isara",
    rules: ["Totoong produkto lang na ibinebenta mo, naka-link sa store kung saan mo ito ibinebenta.", "Bawal ang pang-adult, marahas, peke o kinopyang brand.", "Sinusuri ang bawat video at litrato. Kapag hindi naaprubahan, babalik ang pera mo sa Cash Account mo.", "Hindi seller ang Bingg Bongg. Sa store nangyayari ang bayad, delivery at return."],
  },
  id: {
    title: "Bingg Bongg Shop", tabShop: "Toko", tabMine: "Barang Saya", tabPost: "Pasang barang", all: "Semua", search: "Cari di toko",
    empty: "Belum ada barang di sini.", closed: "Bingg Bongg Shop belum dibuka.",
    hostNote: (s) => `Kamu membeli di ${s}. Bingg Bongg hanya menampilkan barangnya — penjual dan ${s} yang mengurus penjualan dan pengiriman.`,
    buyOn: (s) => `Beli di ${s}`, by: "Dijual oleh", buyNow: "Beli Sekarang", back: "Kembali ke toko", notFound: "Barang ini sudah tidak ada di toko.",
    special: (p, d, t) => `Promo peluncuran: ${p} per hari. Bayar ${d} hari di muka — hanya ${t} per barang.`,
    normal: (p, d, t) => `${p} per hari — ${d} hari seharga ${t} per barang, dibayar di muka.`,
    postLead: "Tunjukkan produkmu kepada anggota Bingg Bongg dengan video dan foto. Pembeli menekan link-mu dan membeli di toko tempat kamu berjualan.",
    store: "Tempel link produkmu di samping toko tempat kamu menjualnya", link: "Link produkmu", linkHelp: "Buka produknya di aplikasi toko, tekan Bagikan, salin link-nya lalu tempel di samping toko itu. Hanya link ke toko-toko ini yang boleh.",
    itemTitle: "Nama barang", desc: "Deskripsi", price: "Harga (opsional)", video: "Video", videoHelp: (s) => `Maksimal ${s} detik.`,
    photos: (n) => `Foto (1 sampai ${n})`, pay: (t) => `Bayar ${t} dan pasang`, cash: (b) => `Cash Account kamu: ${b}`, addMoney: "Tambah uang", addOnWeb: "Tambah uang ke Cash Account kamu di binggbongg.com",
    locked: "Barang promo tidak bisa diubah setelah dipasang. Periksa semuanya dulu.", uploading: "Mengunggah…",
    needVideo: "Tambahkan video.", needPhoto: "Tambahkan minimal satu foto.", needLink: "Tempel link produkmu di samping toko tempat kamu menjualnya.", noLinks: "Hapus link-nya. Hanya link produkmu yang boleh, di kotak samping logo toko.", tooLong: (s) => `Videonya lebih dari ${s} detik. Potong dulu.`,
    signIn: "Masuk untuk memasang barang.",
    status: { active: "Tayang", pending_review: "Sedang diperiksa", expired: "Habis", rejected: "Tidak disetujui", removed: "Dihapus" },
    daysLeft: (n) => `Sisa ${n} hari`, ends: (d) => `Berakhir ${d}`, renew: (t) => `Perpanjang ${t}`,
    renewNote: (d, p) => `Perpanjang = ${d} hari lagi dengan ${p} per hari. Bisa diperpanjang di 3 hari terakhir atau setelah habis. Tidak ada perpanjangan otomatis.`,
    del: "Hapus", delConfirm: "Hapus barang ini? Tidak ada pengembalian uang.", views: "dilihat", taps: "klik ke link-mu", specialPlan: "Promo peluncuran",
    noItems: "Kamu belum punya barang.", postFirst: "Pasang barang pertamamu", close: "Tutup",
    rules: ["Hanya produk asli yang kamu jual, dengan link ke toko tempat kamu menjualnya.", "Dilarang produk dewasa, kekerasan, palsu, atau tiruan merek.", "Setiap video dan foto diperiksa. Jika tidak disetujui, uangmu kembali ke Cash Account.", "Bingg Bongg bukan penjual. Pembayaran, pengiriman, dan retur terjadi di toko."],
  },
};

function langFor(country: string, q: string | null): L {
  if (q === "tl" || q === "fil") return "tl";
  if (q === "id" || q === "in") return "id";
  if (q === "en") return "en";
  const c = country.toLowerCase();
  if (c === "philippines" || c === "ph") return "tl";
  if (c === "indonesia" || c === "id") return "id";
  return "en";
}

export function ShopListingsPage() {
  const { user, isLoggedIn } = useSession();
  const [q] = useSearchParams();
  const country = (user?.country || q.get("country") || "").trim();
  const [lang, setLang] = useState<L>(() => langFor(country, q.get("lang")));
  const t = TX[lang];
  const [tab, setTab] = useState<"shop" | "mine" | "post">(() => (q.get("tab") === "mine" ? "mine" : q.get("tab") === "post" ? "post" : "shop"));
  const [settings, setSettings] = useState<ShopListingSettings | null>(null);
  const [loaded, setLoaded] = useState(false);
  const navigate = useNavigate();
  const [term, setTerm] = useState(q.get("q") ?? "");
  const [search, setSearch] = useState(q.get("q") ?? "");
  // Steve, 2026-11-29: tap a video -> that product's own page (video, photos, description, Buy Now).
  const keep = (() => { const k = new URLSearchParams(); for (const n of ["country", "lang"]) { const v = q.get(n); if (v) k.set(n, v); } const x = k.toString(); return x ? "?" + x : ""; })();
  const openItem = (i: ShopListing) => navigate(`/bb-shop/item/${i.id}${keep}`);

  useEffect(() => {
    void fetchShopListingSettings(user?.id, country).then((s) => { setSettings(s); setLoaded(true); });
  }, [user?.id, country]);

  // An old shared link /bb-shop?item=<id> goes to that item's page.
  useEffect(() => {
    const id = Number(q.get("item"));
    if (id > 0) navigate(`/bb-shop/item/${id}${keep}`, { replace: true });
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const priceLine = settings
    ? settings.special_active
      ? t.special(usd(settings.special_price_per_day), settings.special_days, usd(settings.special_total))
      : t.normal(usd(settings.standard_price_per_day), settings.standard_days, usd(settings.standard_total))
    : "";

  return (
    <div className="page sell-ads bbshop" style={{ maxWidth: 820 }}>
      <PageTitle>{t.title}</PageTitle>
      {/* Steve, 2026-11-29: "Please add search bar on top of the page". */}
      <form className="bbshop-search bbshop-search-top" role="search" onSubmit={(e) => { e.preventDefault(); setSearch(term.trim()); setTab("shop"); }}>
        <input className="input" type="search" enterKeyHint="search" value={term} onChange={(e) => { setTerm(e.target.value); if (!e.target.value.trim()) setSearch(""); }} placeholder={t.search} aria-label={t.search} />
        <button className="btn" type="submit" aria-label={t.search}>🔍</button>
      </form>
      <div className="aa-langs" role="group" aria-label="Language">
        {(["en", "tl", "id"] as L[]).map((l) => (
          <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>{({ en: "English", tl: "Tagalog", id: "Indonesia" } as const)[l]}</button>
        ))}
      </div>
      {loaded && (!settings || !settings.available_here) ? (
        <div className="card pad"><p style={{ margin: 0 }}>{t.closed}</p></div>
      ) : !settings ? (
        <p className="muted">…</p>
      ) : (
        <>
          {settings.special_active && <div className="card pad bbshop-special">🎉 {priceLine}</div>}
          <div className="bbshop-tabs" role="tablist">
            {(["shop", "mine", "post"] as const).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
                {k === "shop" ? t.tabShop : k === "mine" ? t.tabMine : t.tabPost}
              </button>
            ))}
          </div>
          {tab === "shop" && <ShopTab t={t} settings={settings} country={country} search={search} onOpen={openItem} />}
          {tab === "mine" && (isLoggedIn && user ? <MineTab t={t} myId={user.id} settings={settings} onOpen={openItem} onPost={() => setTab("post")} /> : <div className="card pad"><Link to="/login">{t.signIn}</Link></div>)}
          {tab === "post" && (isLoggedIn && user ? <PostTab t={t} myId={user.id} settings={settings} priceLine={priceLine} onDone={() => setTab("mine")} /> : <div className="card pad"><Link to="/login">{t.signIn}</Link></div>)}
        </>
      )}
    </div>
  );
}

type T = (typeof TX)["en"];

/** Steve, 2026-11-29: a showcase — 2 videos side by side, all the way down. Each tile plays its video (muted, looping)
 *  only while it is on screen, so a long page never plays dozens of videos at once. */
function ItemCard({ item, onOpen }: { item: ShopListing; onOpen: (i: ShopListing) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio > 0.5) void v.play().catch(() => {}); else v.pause();
    }, { threshold: [0, 0.5, 1] });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <button className="bbshop-card" onClick={() => onOpen(item)}>
      <div className="bbshop-thumb">
        {item.video
          ? <video ref={ref} src={item.video} poster={item.images[0]} muted loop playsInline preload="metadata" />
          : item.images[0] ? <img src={item.images[0]} alt="" loading="lazy" /> : <span>🛍️</span>}
        <span className="bbshop-thumb-store"><img src={storeLogo(item.store_key)} alt="" />{item.store_name}</span>
      </div>
      <div className="bbshop-card-t">{item.title}</div>
      {item.price !== null && <div className="bbshop-card-p">{formatItemPrice(item.price, item.currency)}</div>}
    </button>
  );
}

function ShopTab({ t, settings, country, search, onOpen }: { t: T; settings: ShopListingSettings; country: string; search: string; onOpen: (i: ShopListing) => void }) {
  const { user } = useSession();
  const [store, setStore] = useState("");
  const [items, setItems] = useState<ShopListing[] | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    setItems(null);
    void fetchShopListings({ myUserId: user?.id, country, storeKey: store, q: search }).then((r) => { setItems(r); setMore(r.length === 20); });
  }, [store, search, country, user?.id]);

  const loadMore = () => {
    void fetchShopListings({ myUserId: user?.id, country, storeKey: store, q: search, start: items?.length ?? 0 }).then((r) => {
      setItems((old) => [...(old ?? []), ...r]); setMore(r.length === 20);
    });
  };

  return (
    <>
      <div className="bbshop-chips">
        <button className={store === "" ? "on" : ""} onClick={() => setStore("")}>{t.all}</button>
        {settings.stores.map((s) => <button key={s.key} className={store === s.key ? "on" : ""} onClick={() => setStore(s.key)}><img src={storeLogo(s.key)} alt="" />{s.name}</button>)}
      </div>
      {items === null ? <p className="muted">…</p> : items.length === 0 ? <div className="card pad"><p style={{ margin: 0 }}>{t.empty}</p></div> : (
        <div className="bbshop-grid">{items.map((i) => <ItemCard key={i.id} item={i} onOpen={onOpen} />)}</div>
      )}
      {more && <button className="btn ghost" style={{ marginTop: 12 }} onClick={loadMore}>…</button>}
    </>
  );
}

/** The product's own page: video, photos, description, seller and Buy Now (to the store it sells on). */
function ItemDetails({ t, item, myId }: { t: T; item: ShopListing; myId?: number | null }) {
  const [photo, setPhoto] = useState(-1); // -1 = the video
  const media = item.video && photo === -1
    ? <video key="v" src={item.video} controls autoPlay playsInline className="bbshop-media" poster={item.images[0]} />
    : <img key={photo} src={item.images[Math.max(0, photo)]} alt="" className="bbshop-media" />;
  const buy = async () => {
    const w = window.open("", "_blank");
    const link = (await recordShopListingClick(item.id, myId)) || item.link;
    if (w) w.location.href = link; else window.location.href = link;
  };
  return (
    <div className="card pad bbshop-item">
      {media}
      <div className="bbshop-strip">
        {item.video && <button className={photo === -1 ? "on" : ""} onClick={() => setPhoto(-1)} aria-label="Video">▶</button>}
        {item.images.map((src, i) => <button key={src} className={photo === i ? "on" : ""} onClick={() => setPhoto(i)}><img src={src} alt="" /></button>)}
      </div>
      <h2 className="bbshop-item-t">{item.title}</h2>
      {item.price !== null && <div className="bbshop-price">{formatItemPrice(item.price, item.currency)}</div>}
      <button className="btn bbshop-buy" onClick={() => void buy()}>
        <img className="bbshop-buy-logo" src={storeLogo(item.store_key)} alt="" />
        <span className="bbshop-buy-txt"><strong>{t.buyNow}</strong><small>{t.buyOn(item.store_name)} ↗</small></span>
      </button>
      <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.55, overflowWrap: "anywhere" }}>{item.description}</p>
      {item.seller && (
        <Link className="bbshop-seller" to={`/profile/${item.seller.id}`}>
          {item.seller.profile_image && <img src={mediaUrl(item.seller.profile_image)} alt="" />}
          <span>{t.by} <strong>{item.seller.fullname || item.seller.username}</strong></span>
        </Link>
      )}
      <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>{t.hostNote(item.store_name)}</p>
    </div>
  );
}

/** Route /bb-shop/item/:id */
export function ShopItemPage() {
  const { user } = useSession();
  const { id } = useParams();
  const [q] = useSearchParams();
  const country = (user?.country || q.get("country") || "").trim();
  const t = TX[langFor(country, q.get("lang"))];
  const [item, setItem] = useState<ShopListing | null | undefined>(undefined);
  useEffect(() => {
    setItem(undefined);
    void fetchShopListing(Number(id), user?.id).then((it) => setItem(it));
    window.scrollTo(0, 0);
  }, [id, user?.id]);
  // Opened straight from a shared link there is nothing to go back to: the arrow then goes to the shop.
  const backTo = window.history.length > 1 ? undefined : `/bb-shop${window.location.search}`;
  return (
    <div className="page bbshop" style={{ maxWidth: 640 }}>
      <PageTitle backTo={backTo}>{t.title}</PageTitle>
      {item === undefined ? <p className="muted">…</p> : item === null ? <div className="card pad"><p style={{ margin: 0 }}>{t.notFound}</p></div> : <ItemDetails t={t} item={item} myId={user?.id} />}
    </div>
  );
}

function MineTab({ t, myId, settings, onOpen, onPost }: { t: T; myId: number; settings: ShopListingSettings; onOpen: (i: ShopListing) => void; onPost: () => void }) {
  const [items, setItems] = useState<ShopListing[] | null>(null);
  const [cash, setCash] = useState(0);
  const [busy, setBusy] = useState(0);
  const load = () => void fetchMyShopListings(myId).then((r) => { setItems(r.items); setCash(r.cash); });
  useEffect(load, [myId]);

  const renew = async (i: ShopListing) => {
    setBusy(i.id);
    const r = await renewShopListing(myId, i.id);
    setBusy(0);
    showGoldAlert(r.message);
    if (r.ok) load();
  };
  const del = async (i: ShopListing) => {
    if (!window.confirm(t.delConfirm)) return;
    const r = await deleteShopListing(myId, i.id);
    showGoldAlert(r.message);
    if (r.ok) load();
  };

  if (items === null) return <p className="muted">…</p>;
  return (
    <>
      <p className="aa-note">{t.cash(usd(cash))} · {inAppWebView() ? t.addOnWeb : <button type="button" className="linklike" onClick={() => void openCashDeposit(myId).then((m) => m && showGoldAlert(m))}>{t.addMoney}</button>}</p>
      {items.length === 0 ? (
        <div className="card pad"><p>{t.noItems}</p><button className="btn" onClick={onPost}>{t.postFirst}</button></div>
      ) : (
        <div className="bbshop-mine">
          {items.map((i) => (
            <div key={i.id} className="card pad bbshop-row">
              <button className="bbshop-row-thumb" onClick={() => onOpen(i)}>{i.images[0] ? <img src={i.images[0]} alt="" /> : "🛍️"}</button>
              <div className="bbshop-row-body">
                <div className="bbshop-card-t">{i.title}</div>
                <div className="bbshop-row-meta">
                  <span className={`bbshop-pill s-${i.status}`}>{t.status[i.status || ""] || i.status}</span>
                  {i.plan === "special" && <span className="bbshop-pill s-special">{t.specialPlan}</span>}
                  <span>{i.store_name}</span>
                </div>
                <div className="bbshop-row-meta muted">
                  {i.is_live && <span>{t.daysLeft(i.days_left ?? 0)} · {t.ends(day(i.ends_at))}</span>}
                  <span>{i.views ?? 0} {t.views} · {i.clicks ?? 0} {t.taps}</span>
                </div>
                {i.status === "rejected" && i.moderation_reason && <div className="bbshop-row-meta" style={{ color: "#ff8a80" }}>{i.moderation_reason}</div>}
                <div className="row" style={{ gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                  {i.can_renew && <button className="btn" disabled={busy === i.id} onClick={() => void renew(i)}>{t.renew(usd(settings.renew_total ?? settings.standard_total))}</button>}
                  {i.status !== "pending_review" && <button className="btn ghost" onClick={() => void del(i)}>{t.del}</button>}
                </div>
                {i.can_renew && <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>{t.renewNote(settings.renew_days ?? settings.standard_days, usd(settings.renew_price_per_day ?? settings.standard_price_per_day))}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function PostTab({ t, myId, settings, priceLine, onDone }: { t: T; myId: number; settings: ShopListingSettings; priceLine: string; onDone: () => void }) {
  const [links, setLinks] = useState<Record<string, string>>({});
  // One item = one link: the store row the seller pasted into.
  const store = Object.keys(links).find((k) => links[k].trim()) ?? "";
  const link = store ? links[store] : "";
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [cash, setCash] = useState<number | null>(null);
  const total = settings.special_active ? settings.special_total : settings.standard_total;
  const currency = currencyFor(settings.country_code);
  const photoUrls = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => photoUrls.forEach((u) => URL.revokeObjectURL(u)), [photoUrls]);
  useEffect(() => { void fetchMyShopListings(myId).then((r) => setCash(r.cash)); }, [myId]);

  const pickVideo = async (f: File | undefined) => {
    if (!f) return;
    const s = await videoSeconds(f);
    if (s > settings.max_video_seconds + 0.5) { showGoldAlert(t.tooLong(settings.max_video_seconds)); return; }
    setVideo(f);
  };
  const pickPhotos = (list: FileList | null) => {
    if (!list) return;
    setPhotos((old) => [...old, ...Array.from(list)].slice(0, settings.max_images));
  };

  const submit = async () => {
    if (!video) { showGoldAlert(t.needVideo); return; }
    if (photos.length === 0) { showGoldAlert(t.needPhoto); return; }
    if (!store) { showGoldAlert(t.needLink); return; }
    if (textHasLink(title) || textHasLink(desc)) { showGoldAlert(t.noLinks); return; }
    setProgress(0);
    const r = await createShopListing({ myUserId: myId, title: title.trim(), description: desc.trim(), price: price.trim() || undefined, currency, storeKey: store, link: link.trim() }, video, photos, setProgress);
    setProgress(null);
    showGoldAlert(r.message);
    if (r.ok) onDone();
  };

  const ready = store && link.trim() && title.trim() && desc.trim() && video && photos.length > 0;
  return (
    <div className="card pad bbshop-form">
      <p style={{ marginTop: 0 }}>{t.postLead}</p>
      <p className="aa-note">{priceLine}</p>
      <label>{t.store}</label>
      <div className="bbshop-stores">
        {settings.stores.map((s) => (
          <div key={s.key} className={"bbshop-store-row" + (store === s.key ? " on" : "") + (store && store !== s.key ? " off" : "")}>
            <img src={storeLogo(s.key)} alt="" />
            <span className="bbshop-store-name">{s.name}</span>
            <input className="input" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label={`${t.link} — ${s.name}`}
              value={links[s.key] ?? ""} placeholder={t.link}
              onChange={(e) => setLinks({ [s.key]: e.target.value })} />
          </div>
        ))}
      </div>
      <small className="muted">{t.linkHelp}</small>
      <label htmlFor="bbs-title">{t.itemTitle}</label>
      <input id="bbs-title" className="input" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />
      <label htmlFor="bbs-desc">{t.desc}</label>
      <textarea id="bbs-desc" className="input" rows={5} maxLength={3000} value={desc} onChange={(e) => setDesc(e.target.value)} />
      <label htmlFor="bbs-price">{t.price} ({currency})</label>
      <input id="bbs-price" className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} />
      <label>{t.video} <small className="muted">{t.videoHelp(settings.max_video_seconds)}</small></label>
      <input type="file" accept="video/*" onChange={(e) => void pickVideo(e.target.files?.[0])} />
      {video && <div className="muted" style={{ fontSize: 13 }}>🎬 {video.name}</div>}
      <label>{t.photos(settings.max_images)}</label>
      <input type="file" accept="image/*" multiple onChange={(e) => { pickPhotos(e.target.files); e.target.value = ""; }} />
      {photoUrls.length > 0 && (
        <div className="bbshop-strip">{photoUrls.map((u, i) => (
          <button key={u} type="button" onClick={() => setPhotos((old) => old.filter((_, j) => j !== i))} aria-label="✕"><img src={u} alt="" /></button>
        ))}</div>
      )}
      {settings.special_active && <p className="aa-note">🔒 {t.locked}</p>}
      {cash !== null && <p className="muted" style={{ margin: "4px 0" }}>{t.cash(usd(cash))} {cash < total && <>· {inAppWebView() ? t.addOnWeb : <button type="button" className="linklike" onClick={() => void openCashDeposit(myId).then((m) => m && showGoldAlert(m))}>{t.addMoney}</button>}</>}</p>}
      <button className="btn bbshop-buy" disabled={!ready || progress !== null} onClick={() => void submit()}>
        {progress !== null ? `${t.uploading} ${Math.round(progress * 100)}%` : t.pay(usd(total))}
      </button>
      <ul className="sa-rules" style={{ marginTop: 14 }}>{t.rules.map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  );
}
