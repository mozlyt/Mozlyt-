// "A client booked your service" email to service providers, in the shared MOZLYT layout.
import { mzEmail, rowsPanel, para, buttonPanel, esc, toText } from './mz-email.ts';

export function providerBookingEmail(name: string, service: string, body: string): { html: string; text: string } {
  const html = mzEmail({
    title: 'New booking for you', preheader: 'A client has booked ' + esc(service) + '.', label: 'PROVIDER',
    heading: 'New booking for you',
    intro: `Hello ${esc(name || 'there')}, a client has just booked a service you handle.`,
    blocks: [
      rowsPanel([['Service', service]]),
      body ? para(esc(body)) : '',
      buttonPanel('Open my dashboard', 'https://mozlyt.com/provider.html'),
      para('MOZLYT will contact the client and confirm the booking with you.', true),
    ],
    footer: 'MOZLYT · Accra, Ghana · Sent to MOZLYT service providers',
  });
  return { html, text: toText(html) };
}
