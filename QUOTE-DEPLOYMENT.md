# Ashcore quote enquiries: internal delivery only

The quote form emails the confirmed Ashcore Gmail once per accepted submission. It does not email customers. Email and WhatsApp remain available when the form is unavailable. Do not merge or enable the form before the owner receives a real, approved smoke-test enquiry.

## Cloudflare setup
1. In the owner’s Cloudflare account, verify the existing Ashcore Gmail under Email Service destination addresses. The owner must accept the verification email for that mailbox.
2. Onboard the dedicated sending subdomain `notify.ashcore.my` for Cloudflare Email Service. Restrict the Worker to `quotes@notify.ashcore.my` as sender and the confirmed Gmail as recipient (already declared in `wrangler.quote.toml`). Do not change apex MX, nameservers, or site routing beyond the single Worker path `ashcore.my/api/quote`.
3. Create a managed Turnstile widget for the Ashcore website. Put its public site key into `quote-form.js` and its secret into the Worker via Cloudflare, never into Git or chat. Validate the configured rate-limiting namespace is unused in the account before deployment.
4. Before making the form public, verify the endpoint with synthetic submissions in both languages using the actual spam check and controlled recipient. Confirm Gmail has received the messages, that the visitor address is set as Reply-To, and that there was no outgoing mail to the visitor. Check failure messaging. Use a staging site and configure its permitted request origin and Turnstile hostname explicitly, then return them to `ashcore.my` for production.
5. Keep request bodies out of logs. There is no separate enquiry database; accepted enquiries are stored in Gmail, with mail routed by Cloudflare. Provider message acceptance is not proof of inbox delivery. A manual retry after an ambiguous network failure can generate a duplicate; the message reference helps identify it.

## Local checks
Run `node --test quote-worker.test.mjs` for Worker checks. With Python Playwright and Chromium available, run `python quote-browser-qa.py` to simulate quote submissions. These tests send no real email.
