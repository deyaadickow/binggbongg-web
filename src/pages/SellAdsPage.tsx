// Sell Ads in Your Town (Steve, 2026-11-29: "How can we make money for our members without us losing any money?
// I wanna bring members in somehow." -> "Yes, build Sell Ads in Your Town").
//
// Any member signs up a local business for a Bingg Bongg video ad and earns the one-time referral commission the
// ad system already pays (tbl_ad_pricing_tiers.referral_commission_monthly, GlobalFunction::creditAdReferralCommission).
// The business pays first; the commission is capped at the real cash it paid (never admin ad credit), so Bingg Bongg
// can never pay out more than came in.
//
// Public page (the phones open it in their own web view with ?code=&country=&lang=): the explainer, this country's
// prices and commissions, the member's code and the link a business owner opens (the ad form with the code filled
// in). Signed in on the web, it also lists the businesses they signed up ("My Businesses").
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { post } from "../lib/api";
import { useSession } from "../lib/session";
import { fetchAdPricingTiers, type AdPricingTier } from "../lib/videoads";
import { PageTitle } from "../components/PageTitle";
import { showGoldAlert } from "../components/GoldToast";

type L = "en" | "tl" | "id" | "es";
const TX: Record<L, {
  title: string; lead: string; never: string; howTitle: string; steps: string[]; pricesTitle: string; pricesFor: (c: string) => string;
  where: string; pays: string; earn: string; city: string; region: string; country: string; month: string; once: string;
  codeTitle: string; codeNote: string; copyCode: string; copyLink: string; shareLink: string; copied: string; signIn: string;
  mineTitle: string; mineEmpty: string; seeAll: string; rulesTitle: string; rules: string[]; ideasTitle: string; ideas: string[];
}> = {
  en: {
    title: "Sell Ads in Your Town", lead: "Earn money helping local businesses advertise on Bingg Bongg.",
    never: "You never pay anything. The business pays for its ad, and you get your commission from that payment.",
    howTitle: "How it works",
    steps: ["Visit a business in your town: a store, salon, restaurant, gym or shop.",
      "Show them Bingg Bongg: their video ad plays in the feed for people in their city, their region or the whole country.",
      "They buy the ad with your code, or open your link and your code is already filled in.",
      "As soon as their payment goes through, your commission lands in your Bingg Bongg wallet."],
    pricesTitle: "What they pay and what you earn", pricesFor: (c) => `Prices in ${c}`,
    where: "Where the ad plays", pays: "Business pays", earn: "You earn", city: "One city", region: "A region / province", country: "The whole country",
    month: "/month", once: "one time, per ad",
    codeTitle: "Your code", codeNote: "Give the business your code, or send them your link: it opens the ad form with your code filled in.",
    copyCode: "Copy code", copyLink: "Copy link", shareLink: "Share link", copied: "Copied!", signIn: "Sign in to get your code.",
    mineTitle: "My Businesses", mineEmpty: "No businesses yet. Your first one is one visit away!", seeAll: "See all my ad earnings",
    rulesTitle: "Good to know",
    rules: ["You earn once for every ad a business buys with your code.", "Ads you buy for yourself don't earn a commission.",
      "Only promise what the ad does: it plays in the Bingg Bongg feed in the places they pick.", "Every ad is reviewed before it runs."],
    ideasTitle: "Who to ask first", ideas: ["Sari-sari and corner stores", "Salons and barbers", "Restaurants and food stalls", "Gyms and dance studios", "Phone and repair shops", "Tutors, events and resorts"],
  },
  tl: {
    title: "Magbenta ng Ads sa Bayan Mo", lead: "Kumita sa pagtulong sa mga lokal na negosyo na mag-advertise sa Bingg Bongg.",
    never: "Wala kang babayaran kahit kailan. Ang negosyo ang magbabayad ng ad nila, at doon manggagaling ang komisyon mo.",
    howTitle: "Paano ito gumagana",
    steps: ["Bisitahin ang isang negosyo sa bayan mo: tindahan, salon, kainan, gym o shop.",
      "Ipakita sa kanila ang Bingg Bongg: lalabas ang video ad nila sa feed ng mga tao sa lungsod nila, sa rehiyon, o sa buong bansa.",
      "Bibilhin nila ang ad gamit ang code mo, o bubuksan nila ang link mo at nakalagay na ang code mo.",
      "Pagpasok ng bayad nila, papasok din ang komisyon mo sa Bingg Bongg wallet mo."],
    pricesTitle: "Magkano ang bayad nila at ang kikitain mo", pricesFor: (c) => `Presyo sa ${c}`,
    where: "Saan lalabas ang ad", pays: "Bayad ng negosyo", earn: "Kikitain mo", city: "Isang lungsod", region: "Isang rehiyon / probinsya", country: "Buong bansa",
    month: "/buwan", once: "isang beses, bawat ad",
    codeTitle: "Ang code mo", codeNote: "Ibigay ang code mo sa negosyo, o ipadala ang link mo: bubukas ang ad form na nakalagay na ang code mo.",
    copyCode: "Kopyahin ang code", copyLink: "Kopyahin ang link", shareLink: "I-share ang link", copied: "Nakopya!", signIn: "Mag-sign in para makuha ang code mo.",
    mineTitle: "Mga Negosyo Ko", mineEmpty: "Wala pang negosyo. Isang bisita lang, makukuha mo na ang una mo!", seeAll: "Tingnan lahat ng kinita ko sa ads",
    rulesTitle: "Dapat mong malaman",
    rules: ["Kikita ka nang isang beses sa bawat ad na binili gamit ang code mo.", "Walang komisyon ang ads na binili mo para sa sarili mo.",
      "Ipangako lang ang ginagawa ng ad: lalabas ito sa Bingg Bongg feed sa mga lugar na pinili nila.", "Sinusuri ang bawat ad bago ito ilabas."],
    ideasTitle: "Sino ang unang lalapitan", ideas: ["Sari-sari store", "Salon at barbero", "Kainan at food stall", "Gym at dance studio", "Cellphone at repair shop", "Tutor, events at resort"],
  },
  id: {
    title: "Jual Iklan di Kotamu", lead: "Dapatkan uang dengan membantu bisnis lokal beriklan di Bingg Bongg.",
    never: "Kamu tidak pernah membayar apa pun. Bisnis membayar iklannya, dan komisimu diambil dari pembayaran itu.",
    howTitle: "Cara kerjanya",
    steps: ["Kunjungi bisnis di kotamu: toko, salon, restoran, gym atau warung.",
      "Tunjukkan Bingg Bongg: iklan video mereka tampil di feed orang-orang di kota, provinsi, atau seluruh negara mereka.",
      "Mereka membeli iklan dengan kodemu, atau membuka tautanmu dan kodemu sudah terisi.",
      "Begitu pembayaran mereka masuk, komisimu masuk ke dompet Bingg Bongg-mu."],
    pricesTitle: "Yang mereka bayar dan yang kamu dapat", pricesFor: (c) => `Harga di ${c}`,
    where: "Tempat iklan tampil", pays: "Bisnis membayar", earn: "Kamu dapat", city: "Satu kota", region: "Satu provinsi", country: "Seluruh negara",
    month: "/bulan", once: "sekali, per iklan",
    codeTitle: "Kodemu", codeNote: "Berikan kodemu ke bisnis, atau kirim tautanmu: formulir iklan terbuka dengan kodemu sudah terisi.",
    copyCode: "Salin kode", copyLink: "Salin tautan", shareLink: "Bagikan tautan", copied: "Disalin!", signIn: "Masuk untuk mendapatkan kodemu.",
    mineTitle: "Bisnis Saya", mineEmpty: "Belum ada bisnis. Bisnis pertamamu hanya satu kunjungan lagi!", seeAll: "Lihat semua penghasilan iklanku",
    rulesTitle: "Perlu diketahui",
    rules: ["Kamu dapat sekali untuk setiap iklan yang dibeli dengan kodemu.", "Iklan yang kamu beli untuk dirimu sendiri tidak mendapat komisi.",
      "Janjikan hanya yang dilakukan iklan: tampil di feed Bingg Bongg di tempat yang mereka pilih.", "Setiap iklan diperiksa sebelum tayang."],
    ideasTitle: "Siapa yang ditawari dulu", ideas: ["Warung dan toko kelontong", "Salon dan barbershop", "Restoran dan warung makan", "Gym dan studio tari", "Toko HP dan servis", "Les, acara dan resort"],
  },
  es: {
    title: "Vende Anuncios en tu Ciudad", lead: "Gana dinero ayudando a negocios locales a anunciarse en Bingg Bongg.",
    never: "Tú nunca pagas nada. El negocio paga su anuncio y tu comisión sale de ese pago.",
    howTitle: "Cómo funciona",
    steps: ["Visita un negocio de tu ciudad: tienda, salón, restaurante, gimnasio o local.",
      "Muéstrales Bingg Bongg: su video anuncio aparece en el feed de la gente de su ciudad, su región o todo el país.",
      "Compran el anuncio con tu código, o abren tu enlace y tu código ya está puesto.",
      "En cuanto se acredita su pago, tu comisión llega a tu billetera de Bingg Bongg."],
    pricesTitle: "Lo que pagan y lo que ganas", pricesFor: (c) => `Precios en ${c}`,
    where: "Dónde se ve el anuncio", pays: "Paga el negocio", earn: "Tú ganas", city: "Una ciudad", region: "Una región / provincia", country: "Todo el país",
    month: "/mes", once: "una vez, por anuncio",
    codeTitle: "Tu código", codeNote: "Dale tu código al negocio o envíale tu enlace: abre el formulario del anuncio con tu código ya puesto.",
    copyCode: "Copiar código", copyLink: "Copiar enlace", shareLink: "Compartir enlace", copied: "¡Copiado!", signIn: "Inicia sesión para obtener tu código.",
    mineTitle: "Mis Negocios", mineEmpty: "Aún no hay negocios. ¡El primero está a una visita!", seeAll: "Ver todas mis ganancias por anuncios",
    rulesTitle: "Bueno saber",
    rules: ["Ganas una vez por cada anuncio que un negocio compra con tu código.", "Los anuncios que compras para ti no generan comisión.",
      "Promete solo lo que hace el anuncio: aparece en el feed de Bingg Bongg en los lugares que elijan.", "Cada anuncio se revisa antes de publicarse."],
    ideasTitle: "A quién ofrecer primero", ideas: ["Tiendas de barrio", "Salones y barberías", "Restaurantes y puestos de comida", "Gimnasios y academias de baile", "Tiendas de celulares y reparación", "Clases, eventos y resorts"],
  },
};

const ES = ["mexico", "spain", "colombia", "argentina", "peru", "venezuela", "chile", "ecuador", "guatemala", "cuba", "bolivia",
  "dominican republic", "honduras", "paraguay", "el salvador", "nicaragua", "costa rica", "panama", "uruguay", "puerto rico"];
function langFor(country: string, q: string | null): L {
  if (q === "tl" || q === "fil") return "tl";
  if (q === "id" || q === "es" || q === "en") return q;
  const c = country.toLowerCase();
  if (c === "philippines") return "tl";
  if (c === "indonesia") return "id";
  if (ES.includes(c)) return "es";
  return "en";
}
const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

interface AdEarning { video_ad_id?: number; advertiser_name?: string | null; status?: string | null; total: number }

export function SellAdsPage() {
  const { user, isLoggedIn } = useSession();
  const q = useMemo(() => new URLSearchParams(window.location.search), []);
  const country = (user?.country || q.get("country") || "Philippines").trim();
  const [lang] = useState<L>(() => langFor(country, q.get("lang")));
  const t = TX[lang];
  const [tiers, setTiers] = useState<AdPricingTier[] | null>(null);
  const [code, setCode] = useState<string | null>(q.get("code"));
  const [mine, setMine] = useState<AdEarning[] | null>(null);

  useEffect(() => { fetchAdPricingTiers().then(setTiers).catch(() => setTiers([])); }, []);
  useEffect(() => {
    if (!user) return;
    post<{ refer_code?: string }>("fetchMyUserDetails", { my_user_id: user.id }).then((r) => { if (r.data?.refer_code) setCode(r.data.refer_code); }).catch(() => undefined);
    post<unknown>("fetchMyAdReferralEarnings", { my_user_id: user.id }).then((r) => {
      const x = r as { ads?: AdEarning[]; data?: AdEarning[] | { ads?: AdEarning[] } };
      const d = Array.isArray(x.data) ? { ads: x.data } : (x.data ?? {});
      setMine(x.ads ?? d.ads ?? []);
    }).catch(() => setMine([]));
  }, [user]);

  // This country's tiers, else the Philippines' (launch market).
  const rows = useMemo(() => {
    if (!tiers) return null;
    const pick = (c: string) => tiers.filter((x) => x.country_name.toLowerCase() === c.toLowerCase());
    const mineC = pick(country);
    const list = mineC.length ? mineC : pick("Philippines");
    const order = { city: 0, state: 1, country: 2 } as Record<string, number>;
    return { name: mineC.length ? country : "Philippines", list: [...list].sort((a, b) => order[a.level] - order[b.level]) };
  }, [tiers, country]);

  const link = code ? `https://www.binggbongg.com/settings/advertise/new?ref=${encodeURIComponent(code)}` : "";
  const copy = (s: string) => navigator.clipboard?.writeText(s).then(() => showGoldAlert(t.copied)).catch(() => undefined);
  const levelName = (l: string) => (l === "city" ? t.city : l === "state" ? t.region : t.country);

  return (
    <div className="page sell-ads" style={{ maxWidth: 720 }}>
      <PageTitle>{t.title}</PageTitle>
      <div className="card pad sa-hero">
        <div className="sa-big">{t.lead}</div>
        <p className="sa-never">{t.never}</p>
      </div>

      <h3 className="sa-h">{t.howTitle}</h3>
      <ol className="sa-steps">{t.steps.map((s, i) => <li key={i}><span className="sa-n">{i + 1}</span><span>{s}</span></li>)}</ol>

      <h3 className="sa-h">{t.pricesTitle}</h3>
      <div className="card">
        {rows === null ? <p className="muted" style={{ padding: 14 }}>…</p> : (
          <>
            <div className="muted" style={{ padding: "10px 14px 0", fontSize: 13 }}>{t.pricesFor(rows.name)}</div>
            <div className="sa-table" role="table">
              <div className="sa-tr sa-th" role="row"><span>{t.where}</span><span>{t.pays}</span><span>{t.earn}</span></div>
              {rows.list.map((r) => (
                <div key={r.id} className="sa-tr" role="row">
                  <span>{levelName(r.level)}</span>
                  <span>{money(Number(r.advertiser_monthly_price))}<small>{t.month}</small></span>
                  <span className="sa-earn">{money(Number(r.referral_commission_monthly))}<small>{t.once}</small></span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <h3 className="sa-h">{t.codeTitle}</h3>
      <div className="card pad">
        {code ? (
          <>
            <div className="sa-code">{code}</div>
            <p className="muted" style={{ fontSize: 13 }}>{t.codeNote}</p>
            <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} style={{ width: "100%", marginBottom: 10 }} />
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <button className="btn" onClick={() => copy(code)}>{t.copyCode}</button>
              <button className="btn ghost" onClick={() => copy(link)}>{t.copyLink}</button>
              {typeof navigator.share === "function" && <button className="btn ghost" onClick={() => navigator.share({ title: t.title, url: link }).catch(() => undefined)}>{t.shareLink}</button>}
            </div>
          </>
        ) : <p className="muted" style={{ margin: 0 }}>{isLoggedIn ? "…" : <Link to="/login">{t.signIn}</Link>}</p>}
      </div>

      {isLoggedIn && (
        <>
          <h3 className="sa-h">{t.mineTitle}</h3>
          <div className="card">
            {mine === null ? <p className="muted" style={{ padding: 14 }}>…</p> : mine.length === 0 ? <p className="muted" style={{ padding: 14 }}>{t.mineEmpty}</p> : mine.map((a, i) => (
              <div key={i} className="row" style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}>
                <b style={{ flex: 1 }}>{a.advertiser_name ?? `Ad #${a.video_ad_id ?? i + 1}`}</b>
                <b style={{ color: "var(--gold)" }}>{money(Number(a.total) || 0)}</b>
              </div>
            ))}
            <Link to="/wallet/ad-referrals" className="sa-all">{t.seeAll} →</Link>
          </div>
        </>
      )}

      <h3 className="sa-h">{t.ideasTitle}</h3>
      <div className="sa-chips">{t.ideas.map((x) => <span key={x}>{x}</span>)}</div>

      <h3 className="sa-h">{t.rulesTitle}</h3>
      <ul className="sa-rules">{t.rules.map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  );
}
