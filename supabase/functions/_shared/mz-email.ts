// MOZLYT email layout, shared by every MOZLYT email (same look as the password reset email).
// Canonical copy: supabase/functions/_shared/mz-email.ts. Each function folder keeps an identical
// copy named mz-email.ts so it deploys on its own; tests/mz-emails.test.mjs checks the copies match.
// Owner's rules: MOZLYT green and mint ring logo, no Lytmoz browns, no written-out browser links.

export const LOGO = 'https://mozlyt.com/img/logo-light.png';
export const WHATSAPP = '+233 53 872 9743';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const F = 'font-family:Arial,Helvetica,sans-serif';
const SERIF = "font-family:Georgia,'Times New Roman',serif";
const INK = '#1C2421', MUTED = '#5C6864', GREEN = '#0F4C3A', MINT = '#ACFCE1', LINE = '#E2E0DB', GOLD = '#C99A49';

/** A white pill button on a deep green panel. href must already be safe (escape it if it holds user data). */
export function buttonPanel(label: string, href: string, caption = ''): string {
  return `<tr><td style="padding:14px 32px 4px 32px">` +
    (caption ? `<p style="margin:0 0 8px 0;${F};font-size:13px;font-weight:bold;letter-spacing:1px;color:${MUTED};text-transform:uppercase">${caption}</p>` : '') +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${GREEN};border-radius:14px"><tr><td align="center" style="padding:22px 12px">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-radius:999px;background:#FFFFFF;border:2px solid ${MINT}">` +
    `<a href="${href}" style="display:inline-block;padding:14px 28px;${F};font-size:16px;font-weight:bold;color:${GREEN};text-decoration:none;border-radius:999px">${label}</a>` +
    `</td></tr></table></td></tr></table></td></tr>`;
}

/** A big value (a code or a shop link) in a deep green panel, for people to read or copy. */
export function valuePanel(caption: string, value: string, mono = true): string {
  const font = mono ? "font-family:'Courier New',Courier,monospace;font-size:32px;letter-spacing:8px" : `${F};font-size:17px;word-break:break-all`;
  return `<tr><td style="padding:14px 32px 4px 32px">` +
    `<p style="margin:0 0 8px 0;${F};font-size:13px;font-weight:bold;letter-spacing:1px;color:${MUTED};text-transform:uppercase">${caption}</p>` +
    `<div style="background:${GREEN};border-radius:14px;padding:18px 14px;text-align:center;${font};font-weight:bold;color:${MINT}">${value}</div></td></tr>`;
}

/** Label/value rows in a light sage box (values are escaped). */
export function rowsPanel(rows: [string, unknown][]): string {
  if (!rows.length) return '';
  const r = rows.map(([k, v], i) => `<tr><td style="padding:9px 14px;${i ? `border-top:1px solid ${LINE};` : ''}${F};font-size:14px;color:${MUTED};vertical-align:top;white-space:nowrap">${esc(k)}</td>` +
    `<td style="padding:9px 14px;${i ? `border-top:1px solid ${LINE};` : ''}${F};font-size:15px;font-weight:bold;color:${INK};vertical-align:top">${esc(v)}</td></tr>`).join('');
  return `<tr><td style="padding:14px 32px 4px 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F3F7F5;border:1px solid #DDE8E3;border-radius:14px">${r}</table></td></tr>`;
}

/** A smaller outlined pill button on white, for a second, softer action. */
export function smallButton(label: string, href: string): string {
  return `<tr><td style="padding:12px 32px 0 32px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-radius:999px;background:#FFFFFF;border:2px solid ${GREEN}">` +
    `<a href="${href}" style="display:inline-block;padding:11px 22px;${F};font-size:15px;font-weight:bold;color:${GREEN};text-decoration:none;border-radius:999px">${label}</a></td></tr></table></td></tr>`;
}

/** Text in a light sage box, keeping line breaks (escaped). For payment details and messages. */
export function textBox(caption: string, text: string): string {
  return `<tr><td style="padding:14px 32px 4px 32px">` +
    (caption ? `<p style="margin:0 0 8px 0;${F};font-size:13px;font-weight:bold;letter-spacing:1px;color:${MUTED};text-transform:uppercase">${caption}</p>` : '') +
    `<div style="background:#F3F7F5;border:1px solid #DDE8E3;border-radius:14px;padding:14px 16px;${F};font-size:15px;line-height:1.6;color:${INK};white-space:pre-line">${esc(text)}</div></td></tr>`;
}

/** A numbered "How to ..." list. Items are trusted HTML. */
export function steps(title: string, items: string[]): string {
  return `<tr><td style="padding:18px 32px 0 32px"><p style="margin:0 0 8px 0;${F};font-size:15px;font-weight:bold;color:${INK}">${title}</p>` +
    `<ol style="margin:0;padding:0 0 0 20px;${F};font-size:15px;line-height:1.6;color:${INK}">` +
    items.map((s) => `<li style="margin:0 0 6px 0">${s}</li>`).join('') + `</ol></td></tr>`;
}

/** A plain paragraph block (trusted HTML). */
export function para(html: string, muted = false): string {
  return `<tr><td style="padding:16px 32px 0 32px"><p style="margin:0;${F};font-size:${muted ? 14 : 15}px;line-height:1.6;color:${muted ? MUTED : INK}">${html}</p></td></tr>`;
}

/** A side note with a gold line, for "Didn't ask for this?" and similar. */
export function note(html: string): string {
  return `<tr><td style="padding:18px 32px 0 32px"><div style="border-left:3px solid ${GOLD};padding:2px 0 2px 12px;${F};font-size:14px;line-height:1.6;color:${MUTED}">${html}</div></td></tr>`;
}

/** Plain-text copy of an email built with mzEmail, for email apps that show text only. */
export function toText(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, '').replace(/<div style="display:none[\s\S]*?<\/div>/i, '')
    .replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_m: string, h: string, l: string) => l.replace(/<[^>]+>/g, '') + ': ' + h.replace(/&amp;/g, '&'))
    .replace(/<li[^>]*>/g, '- ').replace(/<br\s*\/?>/g, '\n')
    .replace(/<\/(p|li|h1|tr|div|ol)>/g, '\n').replace(/<\/td>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#8373;/g, '₵')
    .split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export type MzEmail = {
  title: string;      // <title> and subject-like heading for the browser
  preheader: string;  // the grey line email apps show after the subject
  label: string;      // the small pill next to MOZLYT: ACCOUNT, HQ, SHOP, FRANCHISE, PROVIDER
  heading: string;    // big serif heading (trusted HTML)
  intro: string;      // first paragraph (trusted HTML)
  blocks: string[];   // panels, steps, paragraphs and notes, in order
  help?: string;      // line above the footer rule; defaults to the WhatsApp help line
  footer: string;     // the small line under the card (trusted HTML)
};

export function mzEmail(m: MzEmail): string {
  const help = m.help ?? `Need help? WhatsApp us on ${WHATSAPP}. MOZLYT will never ask you for your password.`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${m.title}</title>
</head>
<body style="margin:0;padding:0;background:#F8F7F4">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${m.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F8F7F4">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:#FFFFFF;border:1px solid ${LINE};border-radius:20px;overflow:hidden">
<tr><td style="background:${GREEN};padding:18px 28px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="vertical-align:middle;padding-right:12px"><img src="${LOGO}" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border:0"></td>
<td style="vertical-align:middle"><span style="${SERIF};font-size:24px;letter-spacing:5px;color:#F8F7F4">MOZLYT</span></td>
<td style="vertical-align:middle;padding-left:10px"><span style="display:inline-block;padding:2px 9px;border:1px solid #3E7A66;border-radius:999px;${F};font-size:11px;letter-spacing:1px;color:${MINT}">${m.label}</span></td>
</tr></table>
</td></tr>
<tr><td style="padding:28px 32px 4px 32px">
<h1 style="margin:0 0 10px 0;${SERIF};font-size:28px;font-weight:normal;line-height:1.2;color:${INK}">${m.heading}</h1>
<p style="margin:0;${F};font-size:15px;line-height:1.6;color:${INK}">${m.intro}</p>
</td></tr>
${m.blocks.join('\n')}
<tr><td style="padding:24px 32px 28px 32px">
<p style="margin:0;padding-top:16px;border-top:1px solid ${LINE};${F};font-size:13px;line-height:1.6;color:${MUTED}">${help}</p>
</td></tr>
</table>
<p style="margin:14px 0 0 0;${F};font-size:12px;color:${MUTED}">${m.footer}</p>
</td></tr>
</table>
</body>
</html>`;
}
