// Advertising Agent (Steve, 2026-11-29: "We need to make one Advertising agents for all members ... We need the same,
// an explainer and a video." -> "keep the ones we have just create another one for all members next to the other two.
// 'Advertising Agent': every member can become one.").
//
// The member's side of what Advertising Agencies offers companies. It promises NOTHING new: it explains the three money
// rules that already exist and hands the member their tools for each.
//   1. Local businesses   -> Sell Ads in Your Town: we make the ad free, the owner pays, the member earns the one-time
//                            ad referral commission (capped at the real cash the business paid).
//   2. Advertisers        -> the agent link (the ad form with the member's code filled in): the same commission per ad.
//   3. New members        -> the invite link: the one referral program, 5% of what each friend earns.
// Public page (the phones open it in their own signed-in web view with ?code=&country=&lang=).
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { post } from "../lib/api";
import { useSession } from "../lib/session";
import { fetchAdPricingTiers, type AdPricingTier } from "../lib/videoads";
import { PageTitle } from "../components/PageTitle";
import { showGoldAlert } from "../components/GoldToast";
import { INVITE_BASE } from "../lib/invite";

type L = "en" | "tl" | "id" | "es";
interface Way { title: string; text: string; button: string }
const TX: Record<L, {
  title: string; lead: string; never: string; waysTitle: string; ways: [Way, Way, Way]; perAd: (n: string) => string; perAdNone: string;
  kitTitle: string; codeLabel: string; adLinkLabel: string; inviteLabel: string; copy: string; share: string; copied: string; signIn: string;
  learnSell: string; rulesTitle: string; rules: string[]; earnings: string;
}> = {
  en: {
    title: "Advertising Agent", lead: "Every member can become a Bingg Bongg Advertising Agent.",
    never: "It's free. You never pay anything. You earn from what businesses and advertisers pay, and from what the members you bring earn.",
    waysTitle: "Three ways to earn",
    ways: [
      { title: "Sign up local businesses", text: "A store, a salon, a restaurant, even a street vendor. Send us their photos and a few words, and we make their video ad for free. When the owner pays to run it, you earn your commission.", button: "Sign up a business" },
      { title: "Bring advertisers", text: "Anyone who wants to advertise on Bingg Bongg opens your agent link. Your code is already filled in, and you earn a commission on every ad they buy.", button: "Copy my agent link" },
      { title: "Bring new members", text: "Share your invite link. You earn 5% of everything each member you bring earns on Bingg Bongg, up to $1,000,000 in total.", button: "Copy my invite link" },
    ],
    perAd: (n) => `Commission per ad in your country: from ${n}`, perAdNone: "Commission per ad: shown on the Sell Ads page.",
    kitTitle: "Your agent kit", codeLabel: "Your code", adLinkLabel: "Agent link (for advertisers)", inviteLabel: "Invite link (for new members)",
    copy: "Copy", share: "Share", copied: "Copied!", signIn: "Sign in to get your code and links.",
    learnSell: "How selling ads to businesses works", earnings: "See my ad earnings",
    rulesTitle: "Good to know",
    rules: ["Your commission comes from the payment, so you only earn when the business or advertiser has paid.", "Ads you buy for yourself don't earn a commission.",
      "Only promise what Bingg Bongg does: the ad plays in the Bingg Bongg feed in the places they pick.", "Every ad is reviewed before it runs."],
  },
  tl: {
    title: "Advertising Agent", lead: "Bawat miyembro ay puwedeng maging Bingg Bongg Advertising Agent.",
    never: "Libre ito. Wala kang babayaran kahit kailan. Kikita ka sa binabayad ng mga negosyo at advertiser, at sa kinikita ng mga miyembrong dinala mo.",
    waysTitle: "Tatlong paraan para kumita",
    ways: [
      { title: "Mag-sign up ng mga lokal na negosyo", text: "Tindahan, salon, kainan, kahit street vendor. Ipadala sa amin ang mga litrato nila at ilang salita, at kami ang gagawa ng video ad nila nang libre. Pagbayad ng may-ari para ilabas ito, kikita ka ng komisyon.", button: "Mag-sign up ng negosyo" },
      { title: "Magdala ng mga advertiser", text: "Ang sinumang gustong mag-advertise sa Bingg Bongg ay bubuksan ang agent link mo. Nakalagay na ang code mo, at kikita ka ng komisyon sa bawat ad na bibilhin nila.", button: "Kopyahin ang agent link ko" },
      { title: "Magdala ng mga bagong miyembro", text: "I-share ang invite link mo. Kikita ka ng 5% ng lahat ng kinikita ng bawat miyembrong dinala mo sa Bingg Bongg, hanggang $1,000,000 sa kabuuan.", button: "Kopyahin ang invite link ko" },
    ],
    perAd: (n) => `Komisyon bawat ad sa bansa mo: mula ${n}`, perAdNone: "Komisyon bawat ad: makikita sa Sell Ads page.",
    kitTitle: "Ang agent kit mo", codeLabel: "Ang code mo", adLinkLabel: "Agent link (para sa mga advertiser)", inviteLabel: "Invite link (para sa mga bagong miyembro)",
    copy: "Kopyahin", share: "I-share", copied: "Nakopya!", signIn: "Mag-sign in para makuha ang code at mga link mo.",
    learnSell: "Paano magbenta ng ads sa mga negosyo", earnings: "Tingnan ang kinita ko sa ads",
    rulesTitle: "Dapat mong malaman",
    rules: ["Sa bayad nanggagaling ang komisyon mo, kaya kikita ka lang kapag nakabayad na ang negosyo o advertiser.", "Walang komisyon ang ads na binili mo para sa sarili mo.",
      "Ipangako lang ang ginagawa ng Bingg Bongg: lalabas ang ad sa Bingg Bongg feed sa mga lugar na pinili nila.", "Sinusuri ang bawat ad bago ito ilabas."],
  },
  id: {
    title: "Agen Iklan", lead: "Setiap member bisa menjadi Agen Iklan Bingg Bongg.",
    never: "Gratis. Kamu tidak pernah membayar apa pun. Kamu mendapat dari yang dibayar bisnis dan pengiklan, dan dari penghasilan member yang kamu ajak.",
    waysTitle: "Tiga cara mendapatkan uang",
    ways: [
      { title: "Daftarkan bisnis lokal", text: "Toko, salon, restoran, bahkan pedagang kaki lima. Kirim foto mereka dan beberapa kata, dan kami buatkan video iklannya gratis. Saat pemilik membayar untuk menayangkannya, kamu mendapat komisi.", button: "Daftarkan bisnis" },
      { title: "Ajak pengiklan", text: "Siapa pun yang ingin beriklan di Bingg Bongg membuka tautan agenmu. Kodemu sudah terisi, dan kamu mendapat komisi dari setiap iklan yang mereka beli.", button: "Salin tautan agenku" },
      { title: "Ajak member baru", text: "Bagikan tautan undanganmu. Kamu mendapat 5% dari semua penghasilan setiap member yang kamu ajak di Bingg Bongg, hingga total $1.000.000.", button: "Salin tautan undanganku" },
    ],
    perAd: (n) => `Komisi per iklan di negaramu: mulai ${n}`, perAdNone: "Komisi per iklan: lihat halaman Jual Iklan.",
    kitTitle: "Perlengkapan agenmu", codeLabel: "Kodemu", adLinkLabel: "Tautan agen (untuk pengiklan)", inviteLabel: "Tautan undangan (untuk member baru)",
    copy: "Salin", share: "Bagikan", copied: "Disalin!", signIn: "Masuk untuk mendapatkan kode dan tautanmu.",
    learnSell: "Cara menjual iklan ke bisnis", earnings: "Lihat penghasilan iklanku",
    rulesTitle: "Perlu diketahui",
    rules: ["Komisimu diambil dari pembayaran, jadi kamu hanya mendapat setelah bisnis atau pengiklan membayar.", "Iklan yang kamu beli untuk dirimu sendiri tidak mendapat komisi.",
      "Janjikan hanya yang dilakukan Bingg Bongg: iklan tampil di feed Bingg Bongg di tempat yang mereka pilih.", "Setiap iklan ditinjau sebelum tayang."],
  },
  es: {
    title: "Agente de Publicidad", lead: "Todo miembro puede ser Agente de Publicidad de Bingg Bongg.",
    never: "Es gratis. Nunca pagas nada. Ganas de lo que pagan los negocios y anunciantes, y de lo que ganan los miembros que traes.",
    waysTitle: "Tres formas de ganar",
    ways: [
      { title: "Inscribe negocios locales", text: "Una tienda, un salón, un restaurante, incluso un vendedor ambulante. Envíanos sus fotos y unas palabras, y hacemos su anuncio en video gratis. Cuando el dueño paga para publicarlo, ganas tu comisión.", button: "Inscribir un negocio" },
      { title: "Trae anunciantes", text: "Quien quiera anunciarse en Bingg Bongg abre tu enlace de agente. Tu código ya está puesto y ganas una comisión por cada anuncio que compren.", button: "Copiar mi enlace de agente" },
      { title: "Trae nuevos miembros", text: "Comparte tu enlace de invitación. Ganas el 5% de todo lo que gana en Bingg Bongg cada miembro que traes, hasta $1,000,000 en total.", button: "Copiar mi enlace de invitación" },
    ],
    perAd: (n) => `Comisión por anuncio en tu país: desde ${n}`, perAdNone: "Comisión por anuncio: en la página Vende Anuncios.",
    kitTitle: "Tu kit de agente", codeLabel: "Tu código", adLinkLabel: "Enlace de agente (para anunciantes)", inviteLabel: "Enlace de invitación (para nuevos miembros)",
    copy: "Copiar", share: "Compartir", copied: "¡Copiado!", signIn: "Inicia sesión para ver tu código y tus enlaces.",
    learnSell: "Cómo vender anuncios a negocios", earnings: "Ver mis ganancias de anuncios",
    rulesTitle: "Bueno saber",
    rules: ["Tu comisión sale del pago, así que solo ganas cuando el negocio o anunciante ya pagó.", "Los anuncios que compras para ti no generan comisión.",
      "Promete solo lo que hace Bingg Bongg: el anuncio aparece en el feed de Bingg Bongg en los lugares que elijan.", "Cada anuncio se revisa antes de publicarse."],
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

export function AdAgentPage() {
  const { user, isLoggedIn } = useSession();
  const q = useMemo(() => new URLSearchParams(window.location.search), []);
  const country = (user?.country || q.get("country") || "Philippines").trim();
  const [lang, setLang] = useState<L>(() => langFor(country, q.get("lang")));
  const t = TX[lang];
  const [tiers, setTiers] = useState<AdPricingTier[] | null>(null);
  const [code, setCode] = useState<string | null>(q.get("code"));
  const [username, setUsername] = useState<string | null>(q.get("username") || user?.username || null);

  useEffect(() => { fetchAdPricingTiers().then(setTiers).catch(() => setTiers([])); }, []);
  useEffect(() => {
    if (!user) return;
    post<{ refer_code?: string; username?: string }>("fetchMyUserDetails", { my_user_id: user.id }).then((r) => {
      if (r.data?.refer_code) setCode(r.data.refer_code);
      if (r.data?.username) setUsername(r.data.username);
    }).catch(() => undefined);
  }, [user]);

  // The smallest per-ad commission in the member's country (else the Philippines', the launch market).
  const minCommission = useMemo(() => {
    if (!tiers) return null;
    const pick = (c: string) => tiers.filter((x) => x.country_name.toLowerCase() === c.toLowerCase());
    const list = pick(country).length ? pick(country) : pick("Philippines");
    const vals = list.map((x) => Number(x.referral_commission_monthly)).filter((n) => n > 0);
    return vals.length ? Math.min(...vals) : 0;
  }, [tiers, country]);

  const adLink = code ? `https://www.binggbongg.com/settings/advertise/new?ref=${encodeURIComponent(code)}` : "";
  const inviteLink = username ? INVITE_BASE + encodeURIComponent(username) : "";
  const copy = (s: string) => { if (s) navigator.clipboard?.writeText(s).then(() => showGoldAlert(t.copied)).catch(() => undefined); };
  const share = (s: string) => { if (s && typeof navigator.share === "function") navigator.share({ title: t.title, url: s }).catch(() => undefined); else copy(s); };

  const kitRow = (label: string, value: string) => (
    <div className="aa-kit-row">
      <div className="aa-kit-label">{label}</div>
      <input className="input" readOnly value={value} onFocus={(e) => e.target.select()} />
      <div className="row" style={{ gap: 8 }}>
        <button className="btn" onClick={() => copy(value)}>{t.copy}</button>
        <button className="btn ghost" onClick={() => share(value)}>{t.share}</button>
      </div>
    </div>
  );

  return (
    <div className="page sell-ads ad-agent" style={{ maxWidth: 720 }}>
      <PageTitle>{t.title}</PageTitle>
      <div className="aa-langs" role="group" aria-label="Language">
        {(["en", "tl", "id", "es"] as L[]).map((l) => (
          <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>{({ en: "English", tl: "Tagalog", id: "Indonesia", es: "Español" } as const)[l]}</button>
        ))}
      </div>
      <div className="card pad sa-hero">
        <div className="sa-big">{t.lead}</div>
        <p className="sa-never">{t.never}</p>
      </div>

      <h3 className="sa-h">{t.waysTitle}</h3>
      <div className="aa-ways">
        <div className="card pad aa-way">
          <div className="aa-way-h"><span className="aa-icon" aria-hidden>🏪</span>{t.ways[0].title}</div>
          <p>{t.ways[0].text}</p>
          {minCommission !== null && <p className="aa-note">{minCommission > 0 ? t.perAd(money(minCommission)) : t.perAdNone}</p>}
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <Link className="btn" to={isLoggedIn ? "/sell-ads/new" : "/login"}>{t.ways[0].button}</Link>
            <Link className="btn ghost" to="/sell-ads">{t.learnSell}</Link>
          </div>
        </div>
        <div className="card pad aa-way">
          <div className="aa-way-h"><span className="aa-icon" aria-hidden>📣</span>{t.ways[1].title}</div>
          <p>{t.ways[1].text}</p>
          {adLink ? <button className="btn" onClick={() => copy(adLink)}>{t.ways[1].button}</button> : !isLoggedIn && <Link to="/login">{t.signIn}</Link>}
        </div>
        <div className="card pad aa-way">
          <div className="aa-way-h"><span className="aa-icon" aria-hidden>👥</span>{t.ways[2].title}</div>
          <p>{t.ways[2].text}</p>
          {inviteLink ? <button className="btn" onClick={() => copy(inviteLink)}>{t.ways[2].button}</button> : !isLoggedIn && <Link to="/login">{t.signIn}</Link>}
        </div>
      </div>

      <h3 className="sa-h">{t.kitTitle}</h3>
      <div className="card pad">
        {code || inviteLink ? (
          <>
            {code && <div className="aa-kit-label">{t.codeLabel}</div>}
            {code && <div className="sa-code">{code}</div>}
            {adLink && kitRow(t.adLinkLabel, adLink)}
            {inviteLink && kitRow(t.inviteLabel, inviteLink)}
            {isLoggedIn && <Link to="/wallet/ad-referrals" className="sa-all">{t.earnings} →</Link>}
          </>
        ) : <p className="muted" style={{ margin: 0 }}>{isLoggedIn ? "…" : <Link to="/login">{t.signIn}</Link>}</p>}
      </div>

      <h3 className="sa-h">{t.rulesTitle}</h3>
      <ul className="sa-rules">{t.rules.map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  );
}
