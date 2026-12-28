// "Your MOZLYT franchise is approved" email, in the shared MOZLYT layout.
import { mzEmail, para, textBox, steps, buttonPanel, esc, toText, WHATSAPP } from './mz-email.ts';

export function approvedEmail(name: string, pay: string): { html: string; text: string } {
  const link = 'https://mozlyt.com/seller.html?kind=franchise';
  const html = mzEmail({
    title: 'Your MOZLYT franchise is approved', preheader: 'Your documents are checked. One step left to open your franchise.', label: 'FRANCHISE',
    heading: 'Your franchise is approved',
    intro: `Hello ${esc(name || 'there')}, good news: your documents have been checked and <b>your MOZLYT franchise application is approved</b>.`,
    blocks: [
      para('To open your franchise, pay the franchise fee (GH&#8373;1,000 a month unless MOZLYT agreed another amount with you), then send us your payment reference.'),
      pay ? textBox('How to pay', pay) : para(`Message MOZLYT on WhatsApp (${WHATSAPP}) for how to pay.`),
      steps('What to do next', [
        'Pay the franchise fee.',
        'Tap “Send my payment reference” below and log in with the email and password you signed up with.',
        'Type your payment reference so MOZLYT can confirm it.',
      ]),
      buttonPanel('Send my payment reference', link),
    ],
    help: `Questions? WhatsApp us on ${WHATSAPP}. MOZLYT will never ask you for your password.`,
    footer: 'MOZLYT · Accra, Ghana · Franchise team',
  });
  return { html, text: toText(html) };
}
