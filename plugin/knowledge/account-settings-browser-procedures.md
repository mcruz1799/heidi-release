# Account settings: browser procedures

These settings are managed in the customer's own logged-in GoHighLevel sub-account. Heidi has no
public API tool for either change. Ask which sub-account to use and have the customer review each
change before saving it. If the screen differs, use its labels rather than guessing a URL or a
request body.

## Allow more than one opportunity per contact in a pipeline

Use this only when the customer wants multiple opportunities for the same contact in the same
pipeline. By default, a second open opportunity is rejected with `OPPORTUNITY_NO_DUPLICATE`.

1. Open the intended sub-account, then **Settings > Objects > Opportunities > Details**.
2. Find **Allow more than one opportunity per contact in the same pipeline**. Read its current
   state and confirm the desired state with the customer.
3. Change the toggle and save if the page offers a Save button.
4. Reload **Details** and check that the toggle still shows the requested state. If it does not,
   report that the change is unverified; do not repeat an opportunity create to test it.

The toggle is not on the **Opportunities & Pipelines** page. Changing it does not remove or
merge existing opportunities.

## Set up a dedicated email sending domain

A fresh sub-account can send through a shared domain, and delivery may be poor. A dedicated
sending subdomain is suitable for client-facing email. The customer must control that domain's
DNS and choose the subdomain to use.

1. In the intended sub-account's **Settings**, find the email sending domain or email service
   settings. Open the dedicated domain setup shown there. If the option is absent, stop and
   report what is visible; the account's email service may differ.
2. Enter the customer-approved subdomain. Copy the DNS record names, types and values from that
   account's setup screen. Have the customer or their DNS administrator add exactly those records
   at the domain host. Do not substitute generic record values.
3. Return to the same setup screen and use its verification control. Wait for the screen to show
   the domain as verified or active; DNS changes can take time to appear.
4. Before relying on client-facing email, send a test from that sub-account and check the
   received message and its sender domain. A "delivered" log alone does not prove inbox arrival.

If verification fails, compare each displayed record with the DNS host's current value and
report the mismatch. Leave existing sending settings in place until the new domain is verified.
