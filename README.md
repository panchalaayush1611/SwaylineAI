# Swayline

Built jointly by [Aayush Panchal](https://github.com/panchalaayush1611) and [Henil Thakkar](https://github.com/Henilt31). Both contributed equally. This public release groups the shared work into two co-authored imports. Primary author order alternates for equal credit.

A supervised operations tool for agency owners. Built with React, Framer Motion, Lenis, GSAP, Canvas, Node and SQL. This branch includes two deployment paths. Do not mix identity sources.

## Run locally

Use Node 24+ and npm ci. Run npm test, npm run build and node scripts/validate-artifact.mjs. For single-profile development run npm run dev and open http://127.0.0.1:4178. It uses workspace.sqlite and a local test identity. Never expose this server through a tunnel or reverse proxy. On a supported Mac a Swift helper invokes Apple Foundation Models. Set SWAYLINE_APPLE=off to skip. The preview does not automatically read .env. It cannot authorize provider connections or founder access.

## Private Sites deployment

The Worker serves this owner's private preview using the trusted Sites identity headers and D1. The gateway must overwrite identity headers. Founder tools require SITES_OWNER_EMAIL_SHA256 set to the SHA-256 hex digest of the lowercase owner email on this host. Set your own Sites project ID before deployment. Do not publish the Worker unchanged on an arbitrary host. The code expects the platform to enforce authentication on private requests. The MCP endpoint provides daily_brief, find_records and propose_task. It never approves external writes. A direct Node deployment requires a separate agent authentication design for remote MCP clients.

## Standalone deployment

Run behind a trusted TLS reverse proxy. Set up server/keys.example as .env only when no file exists. Set TOKEN_KEY to a private random 32-byte value encoded in base64. Keep a secure backup of this key or existing encrypted sessions and connections will become unreadable. Configure the server with secrets from a private secrets manager. Never use frontend build variables for credentials.

Use a dedicated Postgres database in Supabase. Review server/schema.sql and run npm run migrate once with a role that owns these tables. Tables use row security with no browser policies. The Node process must connect as the dedicated table owner, never as the public anon role. Give that role no rights to unrelated tables. Use a verified TLS connection. No Supabase service-role API key is needed. Configure SMTP and email templates with the Supabase OTP token, and enable TOTP. Sign in with an approved test email, enroll your authenticator in Account, sign out, pin FOUNDER_USER_ID to the verified account UUID in Supabase Auth and restart. Confirm a second user has no founder access. Avoid public signups before abuse protection and quota tests. Match server and Supabase signup policies.

Run npm run check, npm run build and npm start. Set the external APP_ORIGIN exactly, with no trailing slash. Deploy two processes on 4301 and 4302 behind deploy/nginx.conf, replacing the example domain and TLS paths. Alternatively run npm run cluster behind one upstream with round-robin Node workers on a single port. Choose one approach. The pool uses up to four connections per process. Verify this fits the project quota. Only enable TRUST_PROXY=loopback when nginx overwrites the real-IP header and the application port is local. Postgres-backed counters apply per process group sharing this database. /healthz checks the database. Version hints stream over /events using a shared two-second SQL check per worker, with periodic fallback. The private Sites edition polls every 15 seconds. No guarantee of immediate provider-side updates.

## Data and authority

Each account has one isolated workspace. A bounded versioned document (1.6 MB) stores records, recent activity, proposals and receipts. A stale update receives HTTP 409. Refresh and recheck it. For larger accounts migrate to normalized tables before rollout. Logs retain the latest 500 events. Account exports contain personal data. Review retention, deletion, backup and restore requirements. No regulated data in this pilot. Support requests and pilot forms write to a dedicated founder queue. The founder can qualify requests and see workspace counts. They do not have an impersonation endpoint or customer token reader.

Access tokens for Google, Slack and HubSpot stay in an AES-GCM vault bound to account and provider. Reconnection changes the revision and invalidates pending proposals. Disconnecting removes the local credential. Revoke access separately at the provider. Gmail imports up to five message headers and prepares drafts. No send endpoint is exposed in the direct adapter. Google Calendar previews 15 events and checks the primary calendar before creating a 30-minute hold. Concurrent remote calendar edits can still race. Slack supports channel discovery and explicit posts, and HubSpot supports first-page contact import and creation. Every direct write requires approval within 15 minutes. A started or uncertain job must be reconciled at the destination before any retry. No automatic external sends. CSV caps at 100 rows. Invoice totals assume two decimal places. Email opt-out suppresses matching direct draft/contact proposals. Maintain your independent suppression list.

Optional Composio support is disabled on the standalone service. The wide catalog is experimental and needs tool-specific allowlists. No n8n or Zapier subscription is needed for the built-in CRM cadence. It calculates internal tasks when stages change. There is no background outbound campaign. The extension directory contains a Chromium side-panel capture tool. Its target is the local preview. The selected excerpt uses a URL fragment which can persist in history. Use only non-sensitive text. Web manifest and supported browsers' floating brief do not provide native OS widgets.

## Release checks

Test live OAuth grants, TOTP recovery, cross-account isolation, payment edge cases, provider outages, reconnects and consent revocation with dedicated test accounts. Configure monitoring without logging cookies, codes, provider payloads or secrets. Test backups and key rotation. Commission an independent security review and adapt legal pages with actual company details before taking customers. Do not claim revenue, payment recovery, certifications or customer results without evidence. Brand assets come from the logos collection via Iconify and retain their owners' marks. Review permissions before public use.
