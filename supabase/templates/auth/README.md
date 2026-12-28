# MOZLYT account emails (Supabase Auth templates)

Built by tools/build-auth-emails.mjs from the shared MOZLYT layout (supabase/functions/_shared/mz-email.ts).
Supabase uses them only once pasted: Supabase > **mozlyt** project (not lytmoz) > Authentication > Emails > Templates.
The password reset normally goes out from the send-password-reset function; recovery.html is the fallback.

| File | Supabase template | Subject |
|---|---|---|
| confirmation.html | Confirm signup | Confirm your email for MOZLYT |
| invite.html | Invite user | You're invited to MOZLYT |
| magic_link.html | Magic link | Your MOZLYT sign-in link |
| email_change.html | Change email address | Confirm your new MOZLYT email |
| recovery.html | Reset password | Reset your MOZLYT password |
| reauthentication.html | Reauthentication | {{ .Token }} is your MOZLYT confirmation code |
