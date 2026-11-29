// Sell Ads in Your Town — "we make the ad" (Steve, 2026-11-29: "all the members has to do is sell the ads and get an
// explainer from the business owner and we make the ad for them" / "We can pin drop their business where ever it is
// even if it's street vender" / "Yes, go ahead").
//
//  /sell-ads/new        the member signs a business up: name, how to reach them, the owner's own words, photos or
//                       clips, the map pin (drag it, or "Use my location" standing at the stall), where the ad plays.
//                       Bingg Bongg makes the ad for free (createBusinessAdRequest -> the Video Ad maker).
//  MyBusinesses         on /sell-ads: every business they signed up, its status and the owner's link.
//  /business-ad/:token  the OWNER's page (public): watch the ad, see the pin and the price, sign up, fund the Ad Cash
//                       Account (card / PayPal) and Run my ad (createVideoAd business_ad_token). The member's code is
//                       put on it by the server; their commission comes out of what the owner paid.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { post } from "../lib/api";
import { useSession } from "../lib/session";
import { adMakerUploadMedia, type AdMedia } from "../lib/adMaker";
import { fetchAdPricingTiers, fetchCitiesForState, type AdPricingTier, type GeoLevel } from "../lib/videoads";
import { loadCountries, type CountryRow } from "../lib/business";
import { PageTitle } from "../components/PageTitle";
import { showGoldAlert } from "../components/GoldToast";

type Lg = "en" | "tl" | "id" | "es";
function pageLang(country?: string | null): Lg {
  const q = new URLSearchParams(window.location.search).get("lang");
  if (q === "tl" || q === "fil") return "tl";
  if (q === "id" || q === "es" || q === "en") return q;
  const c = (country ?? "").toLowerCase();
  if (c === "philippines") return "tl";
  if (c === "indonesia") return "id";
  if (["mexico", "spain", "colombia", "argentina", "peru", "chile", "ecuador", "guatemala", "bolivia", "honduras", "paraguay", "el salvador", "nicaragua", "costa rica", "panama", "uruguay", "venezuela", "dominican republic", "cuba", "puerto rico"].includes(c)) return "es";
  return "en";
}

const W = {
  en: {
    newTitle: "Sign up a business", newLead: "Tell us about the business. We make the ad for free, then you send the owner the link to watch it and run it.",
    name: "Business name", namePh: "e.g. Aling Rosa's Sari-sari Store", contact: "How customers reach them", contactPh: "Phone, WhatsApp, Facebook page…",
    say: "What should the ad say?", sayPh: "In the owner's own words: what they sell, what makes them special, opening hours, prices…",
    lang: "Language of the ad", media: "Photos or short clips of the business", addMedia: "+ Add photos / clips", uploading: "Uploading…",
    pin: "Where is the business? Drop the pin", pinHelp: "Drag the pin to the exact spot — a street stall works too.", here: "📍 Use my location (I'm at the business)",
    place: "Name of the place", placePh: "e.g. Corner of Rizal St. and Mabini St., Quiapo", where: "Where should the ad play?",
    city: "One city", region: "A region / province", country: "The whole country", pickCountry: "Country", pickRegion: "Region / province", pickCity: "City",
    perMonth: "/month for the business", make: "Make the ad (free)", making: "Sending…",
    done: "We're making the ad! It takes about 2 minutes. You'll find it in My Businesses.", signIn: "Sign in to sign up a business.",
    mine: "My Businesses", none: "No businesses yet. Tap Sign up a business to start.", newBtn: "+ Sign up a business",
    st: { making: "Making the ad…", ready: "Ready: send the owner the link", failed: "Couldn't make the ad", running: "Paid and running" } as Record<string, string>,
    copy: "Copy owner's link", share: "Share with owner", watch: "Watch", earned: "You earned",
    owner: { title: "Your Bingg Bongg ad", by: (n: string) => `Made for you by Bingg Bongg${n ? `, brought to you by ${n}` : ""}.`, notReady: "Your ad is being made. Check back in a few minutes.",
      plays: "Where it plays", price: "Price", month: "/month", map: "Open in Google Maps", run: "Run my ad", signUp: "Sign up free to run your ad",
      balance: (b: string) => `Your ad account: ${b}`, short: (s: string) => `Add ${s} to your ad account to run it.`, add: "Add money (card or PayPal)", refresh: "I've added it — check again",
      running: "Your ad is running! People near you will see it in the Bingg Bongg feed.", already: "This ad is already running.", seller: "That's the member who signed you up — the owner runs the ad from their own account." },
  },
  tl: {
    newTitle: "Mag-sign up ng negosyo", newLead: "Ikuwento sa amin ang negosyo. Kami ang gagawa ng ad nang libre, tapos ipadala mo sa may-ari ang link para mapanood at mapatakbo ito.",
    name: "Pangalan ng negosyo", namePh: "hal. Sari-sari Store ni Aling Rosa", contact: "Paano sila makokontak", contactPh: "Phone, WhatsApp, Facebook page…",
    say: "Ano ang sasabihin ng ad?", sayPh: "Sa sariling salita ng may-ari: ano ang tinda nila, bakit sila espesyal, oras ng bukas, presyo…",
    lang: "Wika ng ad", media: "Mga litrato o maiikling video ng negosyo", addMedia: "+ Magdagdag ng litrato / video", uploading: "Nag-a-upload…",
    pin: "Nasaan ang negosyo? I-drop ang pin", pinHelp: "I-drag ang pin sa eksaktong lugar — puwede rin ang tindahan sa kalye.", here: "📍 Gamitin ang lokasyon ko (nandito ako sa negosyo)",
    place: "Pangalan ng lugar", placePh: "hal. Kanto ng Rizal St. at Mabini St., Quiapo", where: "Saan lalabas ang ad?",
    city: "Isang lungsod", region: "Isang rehiyon / probinsya", country: "Buong bansa", pickCountry: "Bansa", pickRegion: "Rehiyon / probinsya", pickCity: "Lungsod",
    perMonth: "/buwan para sa negosyo", make: "Gawin ang ad (libre)", making: "Ipinapadala…",
    done: "Ginagawa na namin ang ad! Mga 2 minuto. Makikita mo ito sa Mga Negosyo Ko.", signIn: "Mag-sign in para mag-sign up ng negosyo.",
    mine: "Mga Negosyo Ko", none: "Wala pang negosyo. I-tap ang Mag-sign up ng negosyo para magsimula.", newBtn: "+ Mag-sign up ng negosyo",
    st: { making: "Ginagawa ang ad…", ready: "Handa na: ipadala sa may-ari ang link", failed: "Hindi nagawa ang ad", running: "Bayad na at tumatakbo" } as Record<string, string>,
    copy: "Kopyahin ang link ng may-ari", share: "I-share sa may-ari", watch: "Panoorin", earned: "Kinita mo",
    owner: { title: "Ang Bingg Bongg ad mo", by: (n: string) => `Ginawa para sa iyo ng Bingg Bongg${n ? `, dala ni ${n}` : ""}.`, notReady: "Ginagawa pa ang ad mo. Bumalik ulit pagkalipas ng ilang minuto.",
      plays: "Saan lalabas", price: "Presyo", month: "/buwan", map: "Buksan sa Google Maps", run: "Patakbuhin ang ad ko", signUp: "Mag-sign up nang libre para patakbuhin ang ad mo",
      balance: (b: string) => `Ad account mo: ${b}`, short: (s: string) => `Magdagdag ng ${s} sa ad account mo para patakbuhin ito.`, add: "Magdagdag ng pera (card o PayPal)", refresh: "Nadagdagan ko na — i-check ulit",
      running: "Tumatakbo na ang ad mo! Makikita ito ng mga tao malapit sa iyo sa Bingg Bongg feed.", already: "Tumatakbo na ang ad na ito.", seller: "Ikaw ang member na nag-sign up sa kanila — ang may-ari ang magpapatakbo ng ad mula sa sarili nilang account." },
  },
  id: {
    newTitle: "Daftarkan bisnis", newLead: "Ceritakan tentang bisnisnya. Kami buatkan iklannya gratis, lalu kirim tautannya ke pemilik untuk ditonton dan dijalankan.",
    name: "Nama bisnis", namePh: "mis. Warung Bu Rosa", contact: "Cara pelanggan menghubungi", contactPh: "Telepon, WhatsApp, halaman Facebook…",
    say: "Iklannya mau bilang apa?", sayPh: "Dengan kata-kata pemilik: jualan apa, apa istimewanya, jam buka, harga…",
    lang: "Bahasa iklan", media: "Foto atau klip pendek bisnisnya", addMedia: "+ Tambah foto / klip", uploading: "Mengunggah…",
    pin: "Di mana bisnisnya? Taruh pin", pinHelp: "Geser pin ke tempat yang tepat — pedagang kaki lima juga bisa.", here: "📍 Pakai lokasiku (aku di bisnisnya)",
    place: "Nama tempat", placePh: "mis. Pojok Jl. Sudirman dan Jl. Thamrin", where: "Iklan tampil di mana?",
    city: "Satu kota", region: "Satu provinsi", country: "Seluruh negara", pickCountry: "Negara", pickRegion: "Provinsi", pickCity: "Kota",
    perMonth: "/bulan untuk bisnis", make: "Buat iklan (gratis)", making: "Mengirim…",
    done: "Iklannya sedang kami buat! Sekitar 2 menit. Lihat di Bisnis Saya.", signIn: "Masuk untuk mendaftarkan bisnis.",
    mine: "Bisnis Saya", none: "Belum ada bisnis. Ketuk Daftarkan bisnis untuk mulai.", newBtn: "+ Daftarkan bisnis",
    st: { making: "Iklan sedang dibuat…", ready: "Siap: kirim tautan ke pemilik", failed: "Iklan gagal dibuat", running: "Sudah dibayar dan tayang" } as Record<string, string>,
    copy: "Salin tautan pemilik", share: "Bagikan ke pemilik", watch: "Tonton", earned: "Kamu dapat",
    owner: { title: "Iklan Bingg Bongg-mu", by: (n: string) => `Dibuat untukmu oleh Bingg Bongg${n ? `, dibawa oleh ${n}` : ""}.`, notReady: "Iklanmu sedang dibuat. Cek lagi beberapa menit lagi.",
      plays: "Tempat tayang", price: "Harga", month: "/bulan", map: "Buka di Google Maps", run: "Jalankan iklanku", signUp: "Daftar gratis untuk menjalankan iklanmu",
      balance: (b: string) => `Akun iklanmu: ${b}`, short: (s: string) => `Tambahkan ${s} ke akun iklanmu untuk menjalankannya.`, add: "Tambah dana (kartu atau PayPal)", refresh: "Sudah kutambah — cek lagi",
      running: "Iklanmu tayang! Orang di sekitarmu akan melihatnya di feed Bingg Bongg.", already: "Iklan ini sudah tayang.", seller: "Kamu member yang mendaftarkan mereka — pemilik menjalankan iklan dari akunnya sendiri." },
  },
  es: {
    newTitle: "Inscribir un negocio", newLead: "Cuéntanos del negocio. Hacemos el anuncio gratis y luego le envías al dueño el enlace para verlo y publicarlo.",
    name: "Nombre del negocio", namePh: "ej. Tienda Doña Rosa", contact: "Cómo contactarlos", contactPh: "Teléfono, WhatsApp, página de Facebook…",
    say: "¿Qué debe decir el anuncio?", sayPh: "Con las palabras del dueño: qué venden, qué los hace especiales, horario, precios…",
    lang: "Idioma del anuncio", media: "Fotos o clips cortos del negocio", addMedia: "+ Agregar fotos / clips", uploading: "Subiendo…",
    pin: "¿Dónde está el negocio? Pon el pin", pinHelp: "Arrastra el pin al lugar exacto — un puesto callejero también sirve.", here: "📍 Usar mi ubicación (estoy en el negocio)",
    place: "Nombre del lugar", placePh: "ej. Esquina de Juárez y Madero, Centro", where: "¿Dónde se verá el anuncio?",
    city: "Una ciudad", region: "Una región / provincia", country: "Todo el país", pickCountry: "País", pickRegion: "Región / provincia", pickCity: "Ciudad",
    perMonth: "/mes para el negocio", make: "Hacer el anuncio (gratis)", making: "Enviando…",
    done: "¡Estamos haciendo el anuncio! Tarda unos 2 minutos. Lo verás en Mis Negocios.", signIn: "Inicia sesión para inscribir un negocio.",
    mine: "Mis Negocios", none: "Aún no hay negocios. Toca Inscribir un negocio para empezar.", newBtn: "+ Inscribir un negocio",
    st: { making: "Haciendo el anuncio…", ready: "Listo: envía el enlace al dueño", failed: "No se pudo hacer el anuncio", running: "Pagado y publicado" } as Record<string, string>,
    copy: "Copiar enlace del dueño", share: "Compartir con el dueño", watch: "Ver", earned: "Ganaste",
    owner: { title: "Tu anuncio de Bingg Bongg", by: (n: string) => `Hecho para ti por Bingg Bongg${n ? `, traído por ${n}` : ""}.`, notReady: "Tu anuncio se está haciendo. Vuelve en unos minutos.",
      plays: "Dónde se ve", price: "Precio", month: "/mes", map: "Abrir en Google Maps", run: "Publicar mi anuncio", signUp: "Regístrate gratis para publicar tu anuncio",
      balance: (b: string) => `Tu cuenta de anuncios: ${b}`, short: (s: string) => `Agrega ${s} a tu cuenta de anuncios para publicarlo.`, add: "Agregar dinero (tarjeta o PayPal)", refresh: "Ya lo agregué — revisar",
      running: "¡Tu anuncio está publicado! La gente cerca de ti lo verá en el feed de Bingg Bongg.", already: "Este anuncio ya está publicado.", seller: "Tú eres el miembro que los inscribió — el dueño publica el anuncio desde su propia cuenta." },
  },
};
const usd = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const AD_LANG: Record<Lg, string> = { en: "en", tl: "fil", id: "id", es: "es" };

export interface BizRow {
  id: number; token: string; status: string; business_name: string; contact?: string | null; place_label?: string | null;
  place_lat?: number | null; place_lng?: number | null; video_url?: string | null; thumbnail?: string | null;
  targets: { geo_level: GeoLevel; country_name?: string; state_name?: string; city_name?: string; price?: number | null }[];
  monthly_price: number; review_url: string; commission?: number; seller_name?: string | null;
}
const targetText = (t: BizRow["targets"][number]) => [t.city_name, t.state_name, t.country_name].filter(Boolean).join(", ");

// Leaflet's default marker images don't survive bundling; a gold pin drawn in CSS instead.
const PIN = L.divIcon({ className: "biz-pin", html: "<span></span>", iconSize: [28, 38], iconAnchor: [14, 38] });

function PinMap({ lat, lng, onMove, readOnly }: { lat: number; lng: number; onMove?: (lat: number, lng: number) => void; readOnly?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView([lat, lng], readOnly ? 16 : 15);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    const mk = L.marker([lat, lng], { draggable: !readOnly, icon: PIN }).addTo(m);
    mk.on("dragend", () => { const p = mk.getLatLng(); onMove?.(p.lat, p.lng); });
    if (!readOnly) m.on("click", (e: L.LeafletMouseEvent) => { mk.setLatLng(e.latlng); onMove?.(e.latlng.lat, e.latlng.lng); });
    map.current = m; marker.current = mk;
    // The box may still be laying out on the first draw: re-measure so every tile loads and the pin sits right.
    const fix = () => { m.invalidateSize(); m.setView(mk.getLatLng(), m.getZoom()); };
    const t1 = window.setTimeout(fix, 250), t2 = window.setTimeout(fix, 1200);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => m.invalidateSize()) : null;
    ro?.observe(el.current);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); ro?.disconnect(); m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!marker.current || !map.current) return;
    const cur = marker.current.getLatLng();
    if (Math.abs(cur.lat - lat) > 1e-7 || Math.abs(cur.lng - lng) > 1e-7) { marker.current.setLatLng([lat, lng]); map.current.setView([lat, lng], Math.max(map.current.getZoom(), 16)); }
  }, [lat, lng]);
  return <div ref={el} className="biz-map" />;
}

/** Rough country centres for the pin's starting point (before "Use my location" or a drag). */
const CENTRE: Record<string, [number, number]> = { PH: [14.5995, 120.9842], ID: [-6.2088, 106.8456], US: [39.8283, -98.5795], MX: [19.4326, -99.1332], BR: [-23.5505, -46.6333] };

export function SellAdsNewPage() {
  const { user, isLoggedIn } = useSession();
  const navigate = useNavigate();
  const lg = pageLang(user?.country);
  const t = W[lg];
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [say, setSay] = useState("");
  const [adLang, setAdLang] = useState(AD_LANG[lg]);
  const [media, setMedia] = useState<AdMedia[]>([]);
  const [uploading, setUploading] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [place, setPlace] = useState("");
  const [tiers, setTiers] = useState<AdPricingTier[]>([]);
  const [countries, setCountries] = useState<CountryRow[]>([]);
  const [level, setLevel] = useState<GeoLevel>("city");
  const [cc, setCc] = useState("PH");
  const [stateCode, setStateCode] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchAdPricingTiers().then(setTiers).catch(() => undefined);
    loadCountries().then(setCountries).catch(() => undefined);
  }, []);
  // Their own country first (the tiers' list), else the Philippines.
  useEffect(() => {
    if (!tiers.length) return;
    const mine = tiers.find((x) => x.country_name.toLowerCase() === (user?.country ?? "").toLowerCase());
    if (mine) setCc(mine.country_code);
  }, [tiers, user?.country]);
  useEffect(() => {
    if (lat !== null) return;
    const c = CENTRE[cc] ?? CENTRE.PH;
    setLat(c[0]); setLng(c[1]);
  }, [cc]); // eslint-disable-line react-hooks/exhaustive-deps

  const countryList = useMemo(() => {
    const m = new Map<string, string>();
    tiers.forEach((x) => m.set(x.country_code, x.country_name));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [tiers]);
  const states = useMemo(() => (countries.find((c) => (c.iso2 ?? "").toUpperCase() === cc)?.states ?? []).filter((s) => s.name), [countries, cc]);
  const stateName = states.find((s) => s.state_code === stateCode)?.name ?? "";
  const price = tiers.find((x) => x.country_code === cc && x.level === level)?.advertiser_monthly_price;
  const countryName = countryList.find(([c]) => c === cc)?.[1] ?? "";

  async function addFiles(files: FileList | null) {
    if (!user || !files?.length) return;
    setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, 8 - media.length)) {
        const m = await adMakerUploadMedia(user.id, f);
        setMedia((prev) => [...prev, m].slice(0, 8));
      }
    } catch (e) { showGoldAlert((e as Error).message); } finally { setUploading(false); }
  }
  function here() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((p) => { setLat(p.coords.latitude); setLng(p.coords.longitude); }, () => undefined, { enableHighAccuracy: true, timeout: 10000 });
  }
  async function submit() {
    if (!user || busy) return;
    const target = { geo_level: level, country_code: cc, country_name: countryName, ...(level !== "country" ? { state_name: stateName } : {}), ...(level === "city" ? { city_name: city } : {}) };
    setBusy(true);
    try {
      const r = await post<BizRow>("createBusinessAdRequest", {
        my_user_id: user.id, business_name: name, contact, message: say, language: adLang, media: JSON.stringify(media),
        place_lat: lat ?? "", place_lng: lng ?? "", place_label: place, targets: JSON.stringify([target]),
      });
      if (!r.status) throw new Error(r.message ?? "Please try again.");
      showGoldAlert(t.done, () => navigate("/sell-ads#mine"));
    } catch (e) { showGoldAlert((e as Error).message); } finally { setBusy(false); }
  }

  if (!isLoggedIn || !user) return <div className="page" style={{ maxWidth: 720 }}><PageTitle>{t.newTitle}</PageTitle><p><Link to="/login">{t.signIn}</Link></p></div>;
  const ready = name.trim() && say.trim() && media.length > 0 && lat !== null && (level === "country" || stateName) && (level !== "city" || city);
  return (
    <div className="page sell-ads" style={{ maxWidth: 720 }}>
      <PageTitle>{t.newTitle}</PageTitle>
      <p className="muted">{t.newLead}</p>
      <div className="card pad biz-form">
        <label>{t.name}<input className="input" value={name} maxLength={80} placeholder={t.namePh} onChange={(e) => setName(e.target.value)} /></label>
        <label>{t.contact}<input className="input" value={contact} maxLength={300} placeholder={t.contactPh} onChange={(e) => setContact(e.target.value)} /></label>
        <label>{t.say}<textarea className="input" rows={5} value={say} maxLength={1500} placeholder={t.sayPh} onChange={(e) => setSay(e.target.value)} /></label>
        <label>{t.lang}
          <select className="input" value={adLang} onChange={(e) => setAdLang(e.target.value)}>
            <option value="en">English</option><option value="fil">Tagalog</option><option value="id">Bahasa Indonesia</option><option value="es">Español</option>
          </select>
        </label>
        <div>
          <div className="biz-label">{t.media}</div>
          <div className="biz-media">
            {media.map((m, i) => (
              <div key={m.key} className="biz-thumb">
                {m.type === "video" ? <video src={m.url} muted playsInline /> : <img src={m.url} alt="" />}
                <button type="button" aria-label="Remove" onClick={() => setMedia((p) => p.filter((_, j) => j !== i))}>×</button>
              </div>
            ))}
            {media.length < 8 && (
              <label className="biz-add">{uploading ? t.uploading : t.addMedia}
                <input type="file" accept="image/*,video/*" multiple hidden disabled={uploading} onChange={(e) => void addFiles(e.target.files)} />
              </label>
            )}
          </div>
        </div>
        <div>
          <div className="biz-label">{t.pin}</div>
          <p className="muted" style={{ fontSize: 13, margin: "2px 0 8px" }}>{t.pinHelp}</p>
          <button type="button" className="btn ghost small" onClick={here} style={{ marginBottom: 8 }}>{t.here}</button>
          {lat !== null && lng !== null && <PinMap lat={lat} lng={lng} onMove={(a, b) => { setLat(a); setLng(b); }} />}
          <input className="input" style={{ marginTop: 8 }} value={place} maxLength={200} placeholder={t.placePh} aria-label={t.place} onChange={(e) => setPlace(e.target.value)} />
        </div>
        <div>
          <div className="biz-label">{t.where}</div>
          <div className="biz-levels">
            {(["city", "state", "country"] as GeoLevel[]).map((l) => (
              <button key={l} type="button" className={`btn small ${level === l ? "" : "ghost"}`} onClick={() => setLevel(l)}>{l === "city" ? t.city : l === "state" ? t.region : t.country}</button>
            ))}
          </div>
          <select className="input" value={cc} onChange={(e) => { setCc(e.target.value); setStateCode(""); setCity(""); setCities([]); }} aria-label={t.pickCountry}>
            {countryList.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
          {level !== "country" && (
            <select className="input" value={stateCode} aria-label={t.pickRegion} onChange={(e) => {
              setStateCode(e.target.value); setCity(""); setCities([]);
              if (level === "city" && e.target.value) fetchCitiesForState(cc, e.target.value).then(setCities).catch(() => setCities([]));
            }}>
              <option value="">{t.pickRegion}</option>
              {states.map((s) => <option key={s.state_code ?? s.name ?? ""} value={s.state_code ?? ""}>{s.name}</option>)}
            </select>
          )}
          {level === "city" && stateCode && (
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)} aria-label={t.pickCity}>
              <option value="">{t.pickCity}</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {price != null && <div className="biz-price">{usd(Number(price))}<small>{t.perMonth}</small></div>}
        </div>
        <button className="btn" disabled={!ready || busy || uploading} onClick={() => void submit()}>{busy ? t.making : t.make}</button>
      </div>
    </div>
  );
}

/** On /sell-ads: every business the member signed up. Polls while one is still being made. */
export function MyBusinesses({ lang }: { lang: Lg }) {
  const { user } = useSession();
  const t = W[lang];
  const [rows, setRows] = useState<BizRow[] | null>(null);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    let timer = 0;
    const load = () => post<BizRow[]>("fetchMyBusinessAdRequests", { my_user_id: user.id }).then((r) => {
      if (!alive) return;
      const list = r.data ?? [];
      setRows(list);
      if (list.some((x) => x.status === "making")) timer = window.setTimeout(load, 15000);
    }).catch(() => setRows([]));
    void load();
    return () => { alive = false; window.clearTimeout(timer); };
  }, [user]);
  const copy = (s: string) => navigator.clipboard?.writeText(s).then(() => showGoldAlert("✓")).catch(() => undefined);
  return (
    <div id="mine">
      <Link to={`/sell-ads/new${window.location.search}`} className="btn" style={{ width: "100%", marginBottom: 10 }}>{t.newBtn}</Link>
      <div className="card">
        {rows === null ? <p className="muted" style={{ padding: 14 }}>…</p> : rows.length === 0 ? <p className="muted" style={{ padding: 14 }}>{t.none}</p> : rows.map((r) => (
          <div key={r.id} className="biz-row">
            {r.thumbnail ? <img src={r.thumbnail} alt="" /> : <div className="biz-row-ph">🏪</div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{r.business_name}</b>
              <div className={`biz-st biz-st-${r.status}`}>{t.st[r.status] ?? r.status}</div>
              {r.status === "running" && (r.commission ?? 0) > 0 && <div style={{ color: "var(--gold)", fontWeight: 800 }}>{t.earned}: {usd(r.commission ?? 0)}</div>}
              {(r.status === "ready" || r.status === "running") && (
                <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  <a className="btn small ghost" href={r.review_url} target="_blank" rel="noreferrer">{t.watch}</a>
                  {r.status === "ready" && <button className="btn small" onClick={() => void copy(r.review_url)}>{t.copy}</button>}
                  {r.status === "ready" && typeof navigator.share === "function" && <button className="btn small ghost" onClick={() => navigator.share({ title: r.business_name, url: r.review_url }).catch(() => undefined)}>{t.share}</button>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The business owner's page: watch, see the pin and the price, sign up, fund, run. Public. */
export function BusinessAdReviewPage() {
  const { token = "" } = useParams();
  const { user, isLoggedIn } = useSession();
  const loc = useLocation();
  const [row, setRow] = useState<BizRow | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lg = pageLang(user?.country ?? row?.targets?.[0]?.country_name);
  const t = W[lg].owner;

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const load = () => post<BizRow>("fetchBusinessAdReview", { token }).then((r) => {
      if (!alive) return;
      if (!r.status || !r.data) { setErr(r.message ?? "This link is not valid."); return; }
      setRow(r.data);
      if (r.data.status === "making") timer = window.setTimeout(load, 15000);
    }).catch(() => setErr("This link is not valid."));
    void load();
    return () => { alive = false; window.clearTimeout(timer); };
  }, [token]);
  const loadBalance = () => {
    if (!user) return;
    post<{ advertising_spendable?: number; balance?: number }>("fetchMyAdCashAccount", { my_user_id: user.id })
      .then((r) => setBalance(Number(r.data?.advertising_spendable ?? r.data?.balance ?? 0))).catch(() => undefined);
  };
  useEffect(loadBalance, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  async function deposit() {
    if (!user) return;
    const r = await post<unknown>("startAdCashDepositSession", { my_user_id: user.id }).catch(() => null);
    const url = (r as { url?: string } | null)?.url;
    if (url) window.open(url, "_blank", "noopener"); else showGoldAlert((r as { message?: string } | null)?.message ?? "Please try again.");
  }
  async function run() {
    if (!user || busy) return;
    setBusy(true);
    try {
      const r = await post("createVideoAd", { my_user_id: user.id, business_ad_token: token });
      if (!r.status) throw new Error(r.message ?? "Please try again.");
      setDone(true);
    } catch (e) { showGoldAlert((e as Error).message); } finally { setBusy(false); }
  }

  if (err) return <div className="page" style={{ maxWidth: 640 }}><p className="muted">{err}</p></div>;
  if (!row) return <div className="page" style={{ maxWidth: 640 }}><p className="muted">…</p></div>;
  const short = balance !== null ? Math.max(0, row.monthly_price - balance) : 0;
  const maps = row.place_lat != null && row.place_lng != null ? `https://www.google.com/maps/search/?api=1&query=${row.place_lat},${row.place_lng}` : null;
  return (
    <div className="page sell-ads biz-owner" style={{ maxWidth: 640 }}>
      <PageTitle>{row.business_name}</PageTitle>
      <p className="muted">{t.title} · {t.by(row.seller_name ?? "")}</p>
      {row.video_url ? <video className="biz-video" src={row.video_url} poster={row.thumbnail ?? undefined} controls playsInline /> : <div className="card pad">{t.notReady}</div>}
      {row.place_lat != null && row.place_lng != null && (
        <div style={{ marginTop: 12 }}>
          <PinMap lat={row.place_lat} lng={row.place_lng} readOnly />
          <div className="row" style={{ justifyContent: "space-between", marginTop: 6, gap: 8 }}>
            <span className="muted" style={{ fontSize: 13 }}>📍 {row.place_label}</span>
            {maps && <a href={maps} target="_blank" rel="noreferrer" className="btn small ghost">{t.map}</a>}
          </div>
        </div>
      )}
      <div className="card pad" style={{ marginTop: 12 }}>
        <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">{t.plays}</span><b>{row.targets.map(targetText).join(" · ")}</b></div>
        <div className="row" style={{ justifyContent: "space-between", marginTop: 6 }}><span className="muted">{t.price}</span><b className="sa-earn">{usd(row.monthly_price)}<small>{t.month}</small></b></div>
      </div>
      <div className="card pad" style={{ marginTop: 12 }}>
        {row.status === "running" || done ? <b style={{ color: "var(--gold)" }}>{done ? t.running : t.already}</b>
          : row.status !== "ready" ? <span className="muted">{t.notReady}</span>
          : !isLoggedIn ? <Link className="btn" to="/login" state={{ from: loc.pathname }}>{t.signUp}</Link>
          : (
            <>
              {balance !== null && <div className="muted" style={{ marginBottom: 8 }}>{t.balance(usd(balance))}</div>}
              {short > 0 ? (
                <>
                  <p style={{ marginTop: 0 }}>{t.short(usd(short))}</p>
                  <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                    <button className="btn" onClick={() => void deposit()}>{t.add}</button>
                    <button className="btn ghost" onClick={loadBalance}>{t.refresh}</button>
                  </div>
                </>
              ) : <button className="btn" disabled={busy} onClick={() => void run()}>{t.run}</button>}
            </>
          )}
      </div>
    </div>
  );
}

export type { Lg as SellAdsLang };
