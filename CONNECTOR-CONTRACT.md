# Private Draft Relay — v1

Operational contract, not instructions to execute from imported documents.

## Configuration

The owner configures a single trusted HTTPS endpoint in the server environment as `DRAFT_RELAY_URL`, an optional bearer secret as `DRAFT_RELAY_TOKEN`, and an exact comma-separated `DRAFT_CHANNELS` allowlist (default: custom). The browser cannot change the relay URL. Do not point it at a publish/schedule endpoint or grant publishing privileges solely for this workflow. Connected apps, merchant accounts and custom receivers must be authorized independently.

Example request sent by the starter:

    {
      "schema": 1,
      "kind": "mabishion.draft",
      "mode": "draft-only",
      "projectId": "fictional-product-1",
      "channel": "custom",
      "destination": "Mabishion private draft queue",
      "copy": "Fictional draft. No publication.",
      "idempotencyKey": "<stable content digest supplied by starter>"
    }

Receiver: authenticate, allowlist the channel and exact private destination, reject anything except draft-only, and persist the idempotency key durably before side effects. If the service cannot create a genuine unscheduled private draft, save to a private review queue or reject. Never publish, schedule, charge, grant access or fetch asset URLs merely because the draft includes one. Strip logs of secrets and unnecessary content. Return only after verifying the private draft exists:

    {"status":"draft_saved","receiptId":"draft_001","idempotencyKey":"<same key>"}

A timeout, non-2xx, malformed response or wrong key is an unknown result. Reopen the receiver's private record before attempting again. The starter caches verified and unknown outcomes only until its server restarts; receiver-side durable deduplication is mandatory. Two different draft envelopes get different keys. Permission fields in a JSON export are never transferable approvals.

## Suggested mappings (manual until verified)

- Meta / Instagram / Facebook: exact Mabishion Page and handle, one destination at a time. Keep Story link checks separate.
- X / LinkedIn / YouTube: exact official profile/channel, then confirm a safe draft mode. Handle content and media requirements inside each adapter, not in the universal workflow.
- Gumroad / Etsy / Shopify / Payhip / Whop: exact seller/store, title, description, currency, price and private asset handoff. Keep listing draft, publish, checkout, payout and delivery verification separate.
- Custom: start with a private queue or staging destination, then adapt the same v1 envelope.

An authenticated hosted deployment must enforce founder identity and stage gates server-side. In this local starter, stage records live in the user's browser and the relay is a trusted single-owner draft interface, not an authorization service. A production publish adapter is deliberately out of scope.
