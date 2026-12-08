# Admin panel setup (about 15 minutes, free)

The website keeps working without any of this. These steps switch the admin panel on.

## 1. Create the database
1. Go to supabase.com, sign up free, click **New project** (pick a strong database password, region: Mumbai).
2. Open **SQL Editor -> New query**, paste all of `supabase/admin.sql`, click **Run**.

## 2. Lock the front door
1. **Authentication -> Sign In / Providers -> Email**: turn **OFF "Allow new users to sign up"**. (Very important: nobody can create an account except you.)
2. **Authentication -> Users -> Add user -> Create new user**: your email and a long unique password (12+ characters). Tick Auto Confirm.
3. Back in **SQL Editor** run (put your email in):
   `insert into admin_users (user_id, role) select id, 'owner' from auth.users where email = 'YOUR-EMAIL';`
   Add staff the same way with role `'staff'` (staff cannot change settings or read the audit log).

## 3. Connect the website (Vercel -> Project -> Settings -> Environment Variables)
| Name | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase -> Project Settings -> API -> Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page, `anon` `public` key |
| `SUPABASE_SERVICE_ROLE_KEY` | same page, `service_role` key. **Secret. Never share, never put in chat or code.** |
| `LEAD_HASH_SALT` | any random 30+ characters |
| `ADMIN_REQUIRE_MFA` | leave out for now (see step 5) |

Then **Deployments -> Redeploy**. Open `/admin` on your site and sign in.

## 4. Use it
Products (price, offer, stock, sold out, hide, add new, photo), Leads (status, notes, follow-up), Settings (WhatsApp number, message, button text, announcement), CSV export. Changes reach the public site within about a minute.

## 5. Two-step sign-in (strongly recommended)
1. Sign in, open `/admin/mfa`, scan the QR with an authenticator app, type the code. Do this for **every** admin account (owner and staff).
2. Check you can sign out and back in with a code.
3. Turn on enforcement in two places: add `ADMIN_REQUIRE_MFA=1` on Vercel and redeploy, and run `update settings set require_mfa = true where id = 1;` in the Supabase SQL Editor. The second one makes the database itself refuse password-only logins, even if someone skips the website.
4. Save the authenticator setup key somewhere safe. If you are ever locked out: Supabase -> Authentication -> Users -> your user -> remove the factor, and run the same SQL with `false`.

Do step 1 before step 3. Until an account has enrolled an authenticator, anyone who steals its password could enroll their own.

## Security in plain words
- The database refuses everyone except the people in `admin_users`, even if the website code had a bug.
- The public website never holds a key that can edit anything. The one powerful key lives only on Vercel's server.
- Sign-up is closed, errors never say whether the email exists, uploads are checked by content (JPG/PNG/WebP, 4 MB), exports are safe to open in Excel, and every change is written to an audit log.
- Rotate the service key (Supabase -> API) if you ever think it leaked.
