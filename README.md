# HandoffOS

HandoffOS is a production-oriented SaaS platform for bidirectional AI and human conversation handoffs. It preserves summaries, messages, customer state, intent, entities, urgency, and recommended actions as work moves from AI to humans or from humans back to AI.

The project includes a complete public website, live interactive handoff demo, developer documentation, authentication, protected workspace dashboard, persistent PostgreSQL data model, secure API keys, handoff API, analytics, integrations, team roles, audit history, support tickets, and Stripe-ready billing.

## Technology

- TanStack Start and React 19
- TypeScript and Tailwind CSS 4
- Supabase Auth for email/password and Google sign-in
- Netlify Database (managed PostgreSQL) with Drizzle ORM
- Stripe Checkout and signed webhooks
- Recharts and Framer Motion
- Zod request validation

## Local Setup

Install dependencies:

```bash
pnpm install
```

Start the local application shell:

```bash
pnpm dev
```

To exercise the full stack locally, use `netlify dev --port 8889` with the `dev` variables and allowlisted callback URL below. Use a Deploy Preview to verify the production-style HTTPS cookies and Google redirect.

## Netlify Configuration

Netlify Database provisions automatically and applies the migrations in `netlify/database/migrations/` during deployment. Workspace data remains in Netlify Database. Netlify Forms is unchanged.

Set these environment variables for Netlify Functions in `production` and `deploy-preview`, and in `dev` if testing locally:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key, not a secret or service-role key |
| `GROQ_API_KEY_ARCHITECT` | Groq API key for Architect; mark as secret |
| `GROQ_MODEL` | Optional Groq chat model override; defaults to `llama-3.3-70b-versatile` |

### Supabase and Google setup

1. In Supabase Authentication → Sign In / Providers → Email, enable Email. To match the requested no-inbox-confirmation signup flow, turn **Confirm email** OFF; Supabase then confirms new email/password accounts immediately. Password recovery still sends an email, so configure custom SMTP for recovery (the default mail service is restricted). If you later turn confirmation back ON, users must verify their email before signing in.
2. In Supabase Authentication → URL Configuration, set **Site URL** to `https://handoffos.netlify.app`. Add these **Redirect URLs**:
   - `https://handoffos.netlify.app/auth/callback`
   - `https://deploy-preview-*--handoffos.netlify.app/auth/callback` (or list each trusted Deploy Preview callback explicitly)
   - `https://agent-*--handoffos.netlify.app/auth/callback` for Agent Runner previews (or allowlist the specific run URL). Test sign-in by opening the preview in its own tab.
   - `http://localhost:8889/auth/callback` for local Netlify Dev, or `http://localhost:3000/auth/callback` for standalone Vite. Add `127.0.0.1` equivalents only if using them.
3. In Google Cloud, create a **Web application** OAuth client. Set its authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback` (copy the callback URL shown by Supabase). Configure the consent screen and add test users if the Google app is in testing. In Supabase Authentication → Sign In / Providers → Google, enable Google and enter the Google client ID and secret there. Do not put the Google client secret in Netlify or frontend code.
4. For password recovery links to open in a different browser, set the Supabase **Reset password** email template link to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`. If you turn email confirmation back ON, also set **Confirm signup** to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`. If using the default PKCE email links, open them in the same browser where the request began.

### Existing accounts

Old sessions and login credentials do not carry over. Before switching production, associate each returning user's verified Supabase account with their existing Netlify Database profile. After independently verifying the account mapping, have a database administrator set that row’s `users.identity_id` to `supabase:<Supabase Auth user UUID>` without changing its `users.id`. This preserves workspace memberships and related data. The app refuses to link accounts by matching email alone. Existing email/password users can set a new password through Supabase recovery once their Supabase user is available. Do not retire the previous provider's administrative access until the account mapping is complete.

Optional Stripe billing requires these server-scoped environment variables:

```text
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_STARTER
STRIPE_PRICE_PROFESSIONAL
STRIPE_PRICE_BUSINESS
```

No secret values belong in client-side variables or committed files.

## Product Flow

1. Create a workspace account.
2. Create a project.
3. Generate a secret API key and save it once.
4. Install an SDK or use the REST endpoint.
5. Send a handoff through `POST /api/v1/handoffs`.
6. Inspect the conversation, preserved context, usage, analytics, and audit activity in the dashboard.

## Database Changes

Edit `db/schema.ts`, then generate a new migration:

```bash
npx drizzle-kit generate --name add_descriptive_change
```

Migrations must remain in `netlify/database/migrations/` so Netlify can apply them automatically.
