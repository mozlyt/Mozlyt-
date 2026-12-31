// The MOZLYT "Reset your password" email (HTML and plain text).
// Same layout as the Lytmoz HQ reset email, in MOZLYT's own palette (docs/design-standard.md).
// The reset flow: one link that opens mozlyt.com/seller.html (or franchise.html) ?type=recovery&token_hash=..., and, since
// 31 Dec 2026, a 6-digit code that can be typed on the franchise sign-in page instead.

const LOGO = 'https://mozlyt.com/img/logo-light.png';
const WHATSAPP = '+233 53 872 9743';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const F = "font-family:Arial,Helvetica,sans-serif";
const SERIF = "font-family:Georgia,'Times New Roman',serif";

export function resetEmailHtml(email: string, link: string, code = ''): string {
  const e = esc(email), l = esc(link), c = esc(String(code).replace(/\D/g, '').slice(0, 10));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>Reset your MOZLYT password</title>
</head>
<body style="margin:0;padding:0;background:#F8F7F4">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Choose a new password for your MOZLYT account. The link works once.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F8F7F4">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:#FFFFFF;border:1px solid #E2E0DB;border-radius:20px;overflow:hidden">
<tr><td style="background:#0F4C3A;padding:18px 28px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="vertical-align:middle;padding-right:12px"><img src="${LOGO}" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border:0"></td>
<td style="vertical-align:middle"><span style="${SERIF};font-size:24px;letter-spacing:5px;color:#F8F7F4">MOZLYT</span></td>
<td style="vertical-align:middle;padding-left:10px"><span style="display:inline-block;padding:2px 9px;border:1px solid #3E7A66;border-radius:999px;${F};font-size:11px;letter-spacing:1px;color:#ACFCE1">ACCOUNT</span></td>
</tr></table>
</td></tr>
<tr><td style="padding:28px 32px 4px 32px">
<h1 style="margin:0 0 10px 0;${SERIF};font-size:28px;font-weight:normal;line-height:1.2;color:#1C2421">Reset your password</h1>
<p style="margin:0;${F};font-size:15px;line-height:1.6;color:#1C2421">We got a request to reset the password for <span style="color:#0F4C3A;font-weight:bold">${e}</span>. Use the button below to choose a new one.</p>
</td></tr>
<tr><td style="padding:14px 32px 4px 32px">
<p style="margin:0 0 8px 0;${F};font-size:13px;font-weight:bold;letter-spacing:1px;color:#5C6864;text-transform:uppercase">Your reset link</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0F4C3A;border-radius:14px"><tr><td align="center" style="padding:22px 12px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-radius:999px;background:#FFFFFF;border:2px solid #ACFCE1">
<a href="${l}" style="display:inline-block;padding:14px 28px;${F};font-size:16px;font-weight:bold;color:#0F4C3A;text-decoration:none;border-radius:999px">Choose a new password</a>
</td></tr></table>
</td></tr></table>
</td></tr>
${c ? `<tr><td style="padding:14px 32px 0 32px">
<p style="margin:0 0 8px 0;${F};font-size:13px;font-weight:bold;letter-spacing:1px;color:#5C6864;text-transform:uppercase">Or type this reset code</p>
<p style="margin:0;padding:14px;border:1px solid #E2E0DB;border-radius:14px;background:#E8F1EE;text-align:center;${F};font-size:28px;font-weight:bold;letter-spacing:8px;color:#0F4C3A">${c}</p>
</td></tr>` : ''}
<tr><td style="padding:18px 32px 0 32px">
<p style="margin:0 0 8px 0;${F};font-size:15px;font-weight:bold;color:#1C2421">How to use it</p>
<ol style="margin:0;padding:0 0 0 20px;${F};font-size:15px;line-height:1.6;color:#1C2421"><li style="margin:0 0 6px 0">Tap “Choose a new password”. It opens MOZLYT on mozlyt.com.</li><li style="margin:0 0 6px 0">Type your new password and tap Save.</li><li style="margin:0 0 6px 0">You’re signed in. Next time, sign in with your new password.</li></ol>
</td></tr>
<tr><td style="padding:16px 32px 0 32px"><p style="margin:0;${F};font-size:14px;line-height:1.6;color:#5C6864">The link works once and stops working after one hour. If it has expired, tap “Forgot password?” again to get a new email.</p></td></tr>
<tr><td style="padding:18px 32px 0 32px"><div style="border-left:3px solid #C99A49;padding:2px 0 2px 12px;${F};font-size:14px;line-height:1.6;color:#5C6864">Didn’t ask for this? You can ignore this email. Your password stays the same, and nobody can change it without this link. If you get these emails again and again, tell us.</div></td></tr>
<tr><td style="padding:24px 32px 28px 32px">
<p style="margin:0;padding-top:16px;border-top:1px solid #E2E0DB;${F};font-size:13px;line-height:1.6;color:#5C6864">Need help? WhatsApp us on ${WHATSAPP}. MOZLYT will never ask you for your password or this link.</p>
</td></tr>
</table>
<p style="margin:14px 0 0 0;${F};font-size:12px;color:#5C6864">MOZLYT · Accra, Ghana · Sent for the MOZLYT account ${e}</p>
</td></tr>
</table>
</body>
</html>`;
}

export function resetEmailText(email: string, link: string, code = ''): string {
  const c = String(code).replace(/\D/g, '').slice(0, 10);
  return [
    'MOZLYT',
    '',
    'Reset your password',
    '',
    `We got a request to reset the password for ${email}. Open this link to choose a new one:`,
    link,
    ...(c ? ['', `Or type this reset code: ${c}`] : []),
    '',
    'How to use it',
    '1. Open the link. It opens MOZLYT on mozlyt.com.',
    '2. Type your new password and tap Save.',
    '3. You are signed in. Next time, sign in with your new password.',
    '',
    'The link works once and stops working after one hour. If it has expired, tap "Forgot password?" again to get a new email.',
    '',
    "Didn't ask for this? You can ignore this email. Your password stays the same.",
    '',
    `Need help? WhatsApp us on ${WHATSAPP}.`,
    `MOZLYT, Accra, Ghana. Sent for the MOZLYT account ${email}`,
  ].join('\n');
}
