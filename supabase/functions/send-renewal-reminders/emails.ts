// Renewal reminders and free-trial tips for MOZLYT shops and franchises, in the shared MOZLYT layout.
import { mzEmail, para, steps, valuePanel, buttonPanel, smallButton, note, esc, toText } from './mz-email.ts';

export const PAY = 'https://mozlyt.com/seller.html#sub';
type Mail = { s: string; html: string; text: string };
const done = (s: string, html: string): Mail => ({ s, html, text: toText(html) });
const hello = (name: string) => `Hello ${esc(name || 'there')},`;

/** Trial ending or subscription renewal. what is "MOZLYT shop" or "MOZLYT franchise". */
export function renewalEmail(subject: string, name: string, what: string, days: number, endDate: string, link: string, trial: boolean): Mail {
  const when = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : 'in ' + days + ' days';
  const franchise = /franchise/i.test(what);
  const html = mzEmail({
    title: esc(subject), preheader: `Your ${esc(what)} ${trial ? 'free trial' : 'plan'} ends ${when}.`, label: franchise ? 'FRANCHISE' : 'SHOP',
    heading: trial ? `Your free trial ends ${when}` : `Time to renew`,
    intro: `${hello(name)} your ${esc(what)} ${trial ? 'free trial' : 'plan'} ends <b>${when}</b> (${esc(endDate)}).`,
    blocks: [
      para(trial ? 'To keep going without a break, choose a plan before it ends.' : 'Renew now so your account is not paused.'),
      buttonPanel(trial ? 'Choose a plan' : 'Renew now', link),
      note('Already cancelled? You can ignore this email.'),
    ],
    footer: 'MOZLYT · Accra, Ghana',
  });
  return done(subject, html);
}

/** Friendly trial emails: tips first, payment button last. k is tip1, tip3 or ended. */
export function tipEmail(k: string, name: string, slug: string): Mail {
  const store = slug ? 'https://mozlyt.com/store.html?s=' + encodeURIComponent(slug) : '';
  const shop = store ? valuePanel('Your shop link', esc(store.replace('https://', '')), false) : '';
  const dash = buttonPanel('Open my dashboard', 'https://mozlyt.com/seller.html');
  const soft = [para('Enjoying your free trial? When you are ready to keep your shop open, you can choose a plan any time.', true), smallButton('See plans and pay', PAY)];
  const base = { label: 'SHOP', footer: 'MOZLYT · Accra, Ghana · Tips for your new shop' };
  if (k === 'tip1') {
    const s = 'Add your first products to your MOZLYT shop';
    return done(s, mzEmail({ ...base, title: esc(s), preheader: 'Three quick steps to get your shop ready today.',
      heading: 'Get your shop ready today', intro: `${hello(name)} welcome to MOZLYT. Here is the quickest way to get your shop ready.`,
      blocks: [steps('Three quick steps', ['<b>Open My products</b> and pick the items you want to sell.', '<b>Set your own price.</b> The difference between our price and yours is your profit.', '<b>Share your shop link</b> with 5 people you know on WhatsApp.']), shop, dash, ...soft] }));
  }
  if (k === 'tip3') {
    const s = '3 simple ways to get your first order';
    return done(s, mzEmail({ ...base, title: esc(s), preheader: 'Most new shops get their first order from people they know.',
      heading: 'Get your first order', intro: `${hello(name)} most new shops get their first order from people they already know. Try these.`,
      blocks: [steps('Three simple ways', ['<b>Post your shop link on your WhatsApp status</b> with a clear photo of your best product.', '<b>Send it to your family and friends</b> and ask them to share with one person each.', '<b>Open the Training tab.</b> The business lessons are free and show you how to talk to customers.']), shop, dash, ...soft] }));
  }
  const s = 'Your MOZLYT free trial has ended';
  return done(s, mzEmail({ ...base, title: esc(s), preheader: 'Choose a plan to keep your shop open.',
    heading: 'Your free trial has ended', intro: `${hello(name)} your free trial has ended. We hope you enjoyed building your shop.`,
    blocks: [para('To keep your shop open and receiving orders, choose a plan. You can pay with Mobile Money or card in a minute.'), buttonPanel('Choose a plan', PAY),
      note('Not ready yet? No problem. Your products and settings are kept safe for you.')] }));
}
