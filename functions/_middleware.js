/**
 * Site-wide sale banner (Luis 17:06 via Cowork 17:35, Jarvis WAKE 13): one line at the
 * top of every HTML page — home, /shop hub, every product page, legal pages.
 * Not on /tiktok/* (TikTok app authorize/callback pages, not shop pages).
 *
 * --- SALE CONFIG: edit this block only to change or end the sale manually ---
 * Single source for the sale; functions/shop/_middleware.js imports it.
 * - `banner`: the site-wide banner. Set false to end it early (one edit).
 * - `active`: the per-card strikethrough sale price on /shop pages. HELD false until
 *   Etsy's and Payhip's sale rounding is read off a live listing (Edith gate 4a, cond. 2;
 *   Jarvis WAKE 13 item 2). Payhip is 50% off too now, so the old "Payhip at full price"
 *   card assumption is void; the banner carries the message until then.
 * - `end` is checked on every request, so both hide themselves after 8 Nov 23:59 ET.
 * - The banner carries no discount code (Cowork ruling, Jarvis 17:31 ET relay); codes
 *   stay the stores' own targeted offers and are never published here.
 */
export const SALE = {
  active: false,
  banner: false,  // R2 revert (N1120-U-REVERT3): explicitly off per scrub-list.md section B point 1, on top of the merge revert (saleOpen() against this stale Oct 8 `end` date already returns false, so this is belt-and-suspenders, not load-bearing)
  percent: 50,
  end: '2026-11-08T23:59:59-05:00',
  label: '50% off through Nov 8',
  // Shop slugs NOT in the sale (per Cowork's report): the per-card sale price skips them,
  // and their /shop/<slug> page gets no banner (Edith FIX). ADHD planner seeded until
  // Luis rules.
  excludeSlugs: ['adhd-daily-planner'],
};

export function saleOpen() {
  return Date.now() < new Date(SALE.end).getTime();
}

function endDay() {
  // "Nov 8", read from SALE.end in Eastern time.
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' })
    .format(new Date(SALE.end));
}

export function bannerText() {
  return `${SALE.percent}% off every binder and card through ${endDay()}`;
}

function bannerHtml() {
  return `<div class="sale-banner" role="note" style="background:#5F6F54;color:#F5EDDB;text-align:center;padding:10px 16px;font-size:15px;line-height:1.4;">${bannerText()}</div>`;
}

/**
 * N1213-F-SITE99 (Luis 13:58 / 14:04, Edith N1213-E-PRICE99 item 1 and addendum 2):
 * one line on /shop and /free, for US visitors only (cf-ipcountry === 'US'; any other
 * or missing country gets no banner, so /uk, /au and /ca visitors see no figure).
 * Words are Edith's item 1, line from Pepper N1213-P-CHANNELS99 section 3. No end date,
 * no former price. To take it down on the day Luis changes the price: banner: false.
 */
export const PRICE99 = { banner: false };

const PRICE99_STYLE = 'background:#5F6F54;color:#F5EDDB;text-align:center;padding:10px 16px;font-size:15px;line-height:1.4;';
// N1216-J-F-BANNER2X (Luis 19:42 via Cowork, root l.10785; Edith order (b), gate l.28534): the
// figure reads largest and first. Size and placement only; the sentence stays word for word.
const PRICE99_FIGURE_STYLE = 'font-size:34px;font-weight:700;line-height:1;';

export function price99BannerHtml(path, country) {
  if (!PRICE99.banner || country !== 'US') return null;
  const p = path.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  let shop;
  if (p === '/shop') shop = 'the shop';
  else if (p === '/free') shop = '<a href="/shop?from=free" style="color:#F5EDDB;text-decoration:underline;">the shop</a>';
  else return null;
  return `<div class="price-banner" role="note" style="${PRICE99_STYLE}">Happy holidays. Every printable in ${shop} is <span style="${PRICE99_FIGURE_STYLE}">$0.99</span>. Thank you for helping a small shop grow.</div>`;
}

export async function onRequest(context) {
  if (/^\/planners\/?$/.test(new URL(context.request.url).pathname)) {
    return new Response(null, { status: 302, headers: { Location: '/shop?from=tiktok' } });
  }
  const res0 = await context.next();
  const type0 = res0.headers.get('content-type') || '';
  const banner99 = type0.includes('text/html')
    ? price99BannerHtml(new URL(context.request.url).pathname, context.request.headers.get('cf-ipcountry'))
    : null;
  const res = banner99
    ? new HTMLRewriter().on('body', { element(el) { el.prepend(banner99, { html: true }); } }).transform(res0)
    : res0;
  if (!SALE.banner || !saleOpen()) return res;
  const type = res.headers.get('content-type') || '';
  if (!type.includes('text/html')) return res;
  const path = new URL(context.request.url).pathname;
  if (path.startsWith('/tiktok')) return res;
  const slug = path.match(/^\/shop\/([a-z0-9-]+)\/?$/);
  if (slug && SALE.excludeSlugs.includes(slug[1])) return res;

  return new HTMLRewriter()
    .on('body', {
      element(el) {
        el.prepend(bannerHtml(), { html: true });
      },
    })
    .transform(res);
}
