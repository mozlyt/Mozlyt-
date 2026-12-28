// Writes the MOZLYT Supabase Auth email templates (supabase/templates/auth/*.html) from the shared layout.
// Run: node --experimental-strip-types tools/build-auth-emails.mjs
// Then paste each file into Supabase > mozlyt project > Authentication > Emails > Templates (see supabase/templates/auth/README.md).
import fs from 'node:fs';
import { mzEmail, buttonPanel, valuePanel, steps, note, para } from '../supabase/functions/_shared/mz-email.ts';

const U = '{{ .ConfirmationURL }}';
const foot = 'MOZLYT · Accra, Ghana · Sent for the MOZLYT account {{ .Email }}';
const T = [
  ['confirmation', 'Confirm signup', 'Confirm your email for MOZLYT', mzEmail({ title: 'Confirm your email', preheader: 'One tap to finish setting up your MOZLYT account.', label: 'ACCOUNT',
    heading: 'Confirm your email', intro: 'Welcome to MOZLYT. Tap the button below to confirm {{ .Email }} and finish setting up your account.',
    blocks: [buttonPanel('Confirm my email', U), note('Didn’t sign up for MOZLYT? You can ignore this email, and no account will be made.')], footer: foot })],
  ['invite', 'Invite user', "You're invited to MOZLYT", mzEmail({ title: 'You’re invited to MOZLYT', preheader: 'Accept your invitation to MOZLYT.', label: 'ACCOUNT',
    heading: 'You’re invited to MOZLYT', intro: 'You have been invited to join MOZLYT. Tap the button below to accept and choose your password.',
    blocks: [buttonPanel('Accept the invitation', U), note('Weren’t expecting this invitation? You can ignore this email.')], footer: foot })],
  ['magic_link', 'Magic link', 'Your MOZLYT sign-in link', mzEmail({ title: 'Sign in to MOZLYT', preheader: 'Your one-time link to sign in to MOZLYT.', label: 'ACCOUNT',
    heading: 'Sign in to MOZLYT', intro: 'Tap the button below to sign in as {{ .Email }}.',
    blocks: [buttonPanel('Sign in', U), para('The link works once and stops working after one hour.', true), note('Didn’t ask to sign in? You can ignore this email. Nobody can sign in without this link.')], footer: foot })],
  ['email_change', 'Change email address', 'Confirm your new MOZLYT email', mzEmail({ title: 'Confirm your new email', preheader: 'Confirm the new email address for your MOZLYT account.', label: 'ACCOUNT',
    heading: 'Confirm your new email', intro: 'You asked to change the email on your MOZLYT account from {{ .Email }} to <b>{{ .NewEmail }}</b>. Tap the button below to confirm the change.',
    blocks: [buttonPanel('Confirm the new email', U), note('Didn’t ask for this change? Don’t tap the button, and message us on WhatsApp so we can help keep your account safe.')], footer: foot })],
  ['recovery', 'Reset password', 'Reset your MOZLYT password', mzEmail({ title: 'Reset your MOZLYT password', preheader: 'Choose a new password for your MOZLYT account. The link works once.', label: 'ACCOUNT',
    heading: 'Reset your password', intro: 'We got a request to reset the password for {{ .Email }}. Use the button below to choose a new one.',
    blocks: [buttonPanel('Choose a new password', U, 'Your reset link'), steps('How to use it', ['Tap “Choose a new password”. It opens MOZLYT on mozlyt.com.', 'Type your new password and tap Save.', 'You’re signed in. Next time, sign in with your new password.']),
      para('The link works once and stops working after one hour. If it has expired, tap “Forgot password?” again to get a new email.', true),
      note('Didn’t ask for this? You can ignore this email. Your password stays the same, and nobody can change it without this link.')], footer: foot })],
  ['reauthentication', 'Reauthentication', '{{ .Token }} is your MOZLYT confirmation code', mzEmail({ title: 'Confirm it’s you', preheader: 'Your MOZLYT confirmation code.', label: 'ACCOUNT',
    heading: 'Confirm it’s you', intro: 'Type this code in MOZLYT to confirm it’s you. It stops working after a few minutes.',
    blocks: [valuePanel('Your confirmation code', '{{ .Token }}'), note('Didn’t ask for this code? You can ignore this email.')], footer: foot })],
];
const dir = new URL('../supabase/templates/auth/', import.meta.url);
let md = '# MOZLYT account emails (Supabase Auth templates)\n\nBuilt by tools/build-auth-emails.mjs from the shared MOZLYT layout (supabase/functions/_shared/mz-email.ts).\nSupabase uses them only once pasted: Supabase > **mozlyt** project (not lytmoz) > Authentication > Emails > Templates.\nThe password reset normally goes out from the send-password-reset function; recovery.html is the fallback.\n\n| File | Supabase template | Subject |\n|---|---|---|\n';
for (const [f, name, subject, html] of T) { fs.writeFileSync(new URL(f + '.html', dir), html + '\n'); md += `| ${f}.html | ${name} | ${subject} |\n`; }
fs.writeFileSync(new URL('README.md', dir), md);
fs.writeFileSync(new URL('subjects.json', dir), JSON.stringify(T.map(([f, name, subject]) => ({ file: f + '.html', template: name, subject })), null, 1) + '\n');
console.log('wrote', T.length);
