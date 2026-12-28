// The MOZLYT HQ alert email (to info@mozlyt.com), in the shared MOZLYT layout.
import { mzEmail, rowsPanel, buttonPanel, esc, toText } from './mz-email.ts';

export function alertEmail(title: string, tab: string, rows: [string, string][]): { html: string; text: string } {
  const link = 'https://mozlyt.com/admin.html#go=' + encodeURIComponent(tab);
  const html = mzEmail({
    title: esc(title), preheader: esc(title) + ' in MOZLYT HQ.', label: 'HQ',
    heading: esc(title), intro: 'Here are the details. Open MOZLYT HQ to deal with it.',
    blocks: [rowsPanel(rows), buttonPanel('Open in MOZLYT HQ', link)],
    help: 'You get this email because you look after MOZLYT HQ. Turn on phone alerts in HQ, under Alerts &amp; notifications, to hear about it sooner.',
    footer: 'MOZLYT HQ · Accra, Ghana',
  });
  return { html, text: toText(html) };
}
