# Ashcore quote enquiries
This is a staged implementation. Do not merge or activate it until the sender, endpoint and delivery are verified. The original contact links remain available if the form cannot start. The unconfigured frontend does not render a form.

## One-time configuration
1. Authorise use of Resend for quote email. Verify a **sending subdomain** (`notify.ashcore.my`) in Resend using its supplied DNS records. Do not change the apex web or mail routing. Create a sending-only API key limited to that verified subdomain.
2. In the Ashcore Cloudflare account, create a Turnstile managed widget allowing `ashcore.my`. Use its public site key in place of the placeholder in `quote-form.js`. Keep its secret out of Git and chat.
3. Validate the Worker rate-limiting namespace ID is unused in the account; deploy the Worker configuration with route `ashcore.my/api/quote` and add `TURNSTILE_SECRET` and `RESEND_API_KEY` as Worker secrets. The Worker accepts only same-origin JSON for this route. There is no database; submissions are sent via Resend and retained according to provider/inbox settings. Confirm the website's privacy wording covers the service and avoid retaining enquiry details in Worker logs.
4. Verify the exact recipient spelling on the existing homepage. The code sends internal messages to that confirmed Gmail and sets Reply-To to the visitor. Confirmation emails from `quotes@notify.ashcore.my` use a fixed, generic message and Reply-To to Ashcore.
5. Test in a staging copy with the approved sender and approved, controlled addresses. Verify both Gmail receipts and both customer-language confirmations, not just the success banner. Test with Turnstile enabled, simulate temporary failure, and inspect the rate limit. Then publish the preview branch and run a production smoke test. If the provider or domain is not ready, do not enable the live widget.

## Local checks
Run `node --test quote-worker.test.mjs`. Tests use synthetic details and simulated provider responses; they do not send any real email.

Automatic confirmations are not marketing emails. If confirmation delivery fails after the internal submission is accepted, the UI shows a truthful receipt notice without asking the visitor to submit again.
