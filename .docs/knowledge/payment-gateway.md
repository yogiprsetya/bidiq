# SumoPod Payment Gateway — Integration Reference

Integrate the SumoPod payment gateway: create payments, redirect customers to a hosted payment link, and receive webhook notifications when the payment resolves.

- **Sandbox base URL:** `https://api-pay-sandbox.sumopod.com`
- **Hosted payment link format:** `https://pay.sumopod.com/pay/{payment_id}`
- **Auth:** `X-Api-Key` header, using the project API key from the dashboard.
- **Currency:** IDR.

---

## 1. Authentication

Every API request must include your project API key:

```
X-Api-Key: YOUR_API_KEY
Content-Type: application/json
```

Keys are issued per project and are visible (masked, reveal/copy) in the dashboard under the Quick Start panel.

---

## 2. Payment methods

| Method       | `payment_method_type_code` | Settlement        | Fee           |
| ------------ | -------------------------- | ----------------- | ------------- |
| QRIS         | `qris`                     | 2 days            | 0.7% + Rp 300 |
| QRIS Instant | `QRIS_INSTANT`             | 0 days (same day) | 1.5% + Rp 300 |

> Casing note: the dashboard lists QRIS as lowercase `qris`, but the sample request sends `"QRIS"`, and webhook payloads report `"payment_method": "qris"`. Treat the code as case-insensitive only if confirmed with support; otherwise copy the exact string from the dashboard's Supported Payment Methods list.

---

## 3. Create a payment

`POST /api/v1/payments`

### Request

```bash
curl -X POST https://api-pay-sandbox.sumopod.com/api/v1/payments \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: YOUR_API_KEY" \
  -d '{
    "order_id": "INV-2026-001",
    "amount": 50000,
    "currency": "IDR",
    "expires_in_hours": 24,
    "success_return_url": "https://yourapp.com/success",
    "cancel_return_url": "https://yourapp.com/cancel",
    "payment_method_type_code": "QRIS"
  }'
```

### Request fields

| Field                      | Type         | Required | Notes                                                                           |
| -------------------------- | ------------ | -------- | ------------------------------------------------------------------------------- |
| `order_id`                 | string       | Yes      | Your own invoice/order reference. Echoed back in responses and webhooks.        |
| `amount`                   | integer      | Yes      | Gross amount in the smallest currency unit as shown (e.g. `50000` = Rp 50.000). |
| `currency`                 | string       | Yes      | `IDR`.                                                                          |
| `expires_in_hours`         | integer      | No       | Defaults to 24. **Maximum allowed is 24.**                                      |
| `success_return_url`       | string (URL) | No       | Overrides the project's configured success URL for this payment only.           |
| `cancel_return_url`        | string (URL) | No       | Overrides the project's configured cancel URL for this payment only.            |
| `payment_method_type_code` | string       | No       | One of the codes in the table above. Omit to let the customer choose.           |

### Response

```json
{
  "payment_id": "uuid",
  "order_id": "INV-2026-001",
  "amount": 50000,
  "fee": 750,
  "net_amount": 49250,
  "payment_link_url": "https://pay.sumopod.com/pay/uuid",
  "status": "pending",
  "expires_at": "2026-01-01T12:00:00Z"
}
```

| Field              | Notes                                     |
| ------------------ | ----------------------------------------- |
| `payment_id`       | UUID. Primary identifier for the payment. |
| `fee`              | Gateway fee deducted from `amount`.       |
| `net_amount`       | `amount - fee`; what settles to you.      |
| `payment_link_url` | Redirect the customer here to pay.        |
| `status`           | `pending` on creation.                    |
| `expires_at`       | ISO 8601 UTC.                             |

---

## 4. Webhooks

Configure the webhook URL in the dashboard **Settings** tab. SumoPod sends HTTP `POST` requests when payment events occur.

### Events

| `event_type`        | Meaning                                                |
| ------------------- | ------------------------------------------------------ |
| `payment.completed` | Payment successfully completed.                        |
| `payment.failed`    | Payment failed.                                        |
| `payment.expired`   | Payment link expired without payment.                  |
| `payment.test`      | Test event, triggered manually from the Settings page. |

### Payload

```json
{
  "event_type": "payment.completed",
  "data": {
    "payment_id": "uuid",
    "order_id": "INV-2026-001",
    "amount": 50000,
    "fee": 750,
    "net_amount": 49250,
    "status": "completed",
    "payment_method": "qris",
    "completed_at": "2026-06-18T12:00:00Z"
  }
}
```

### Expected response

Your endpoint must return a `2xx` status **within 10 seconds**. Otherwise the webhook is marked failed and can be resent manually from the Webhooks tab.

---

## 5. Verifying webhooks

Two independent mechanisms are offered. Signature verification is the stronger one; token comparison is the simpler one.

### Option A — Svix signature (recommended)

Each request carries three headers: `svix-id`, `svix-timestamp`, `svix-signature`. The signing secret (`whsec_...`) comes from the **Settings** tab.

Algorithm:

1. Strip the `whsec_` prefix from the secret and base64-decode the remainder into bytes.
2. Build the signed content as `{svix-id}.{svix-timestamp}.{raw body}`.
3. Compute `HMAC-SHA256(secretBytes, signedContent)` and base64-encode it.
4. `svix-signature` may hold multiple space-separated `v1,<sig>` entries (this occurs for roughly 24h after a secret rotation). Split on spaces, take the part after the comma, and check whether your computed signature is among them.

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(secret, svixId, svixTimestamp, svixSignature, rawBody) {
  const secretBytes = Buffer.from(secret.replace('whsec_', ''), 'base64');
  const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;

  const expectedSignature = crypto.createHmac('sha256', secretBytes).update(signedContent).digest('base64');

  // svix-signature may contain multiple space-separated "v1,<sig>" values
  // (this happens for ~24h after rotating the secret)
  const signatures = svixSignature.split(' ').map((s) => s.split(',')[1]);
  return signatures.includes(expectedSignature);
}

// Express route, use express.raw() so req.body stays unparsed
app.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const isValid = verifyWebhookSignature(
    process.env.WEBHOOK_SECRET, // whsec_...
    req.headers['svix-id'],
    req.headers['svix-timestamp'],
    req.headers['svix-signature'],
    req.body.toString('utf8')
  );

  if (!isValid) {
    return res.status(401).send('Invalid signature');
  }

  const event = JSON.parse(req.body);
  console.log('Verified webhook:', event.event_type);
  res.sendStatus(200);
});
```

**Critical:** use the raw, unparsed request body. A single reformatted whitespace character breaks the signature match. For production, prefer Svix's official verification libraries over a hand-rolled implementation: <https://docs.svix.com/receiving/verifying-payloads/how>

### Option B — Static webhook token

Every request also includes an `X-Webhook-Token` header. Get the project's token (`whtok_...`) from **Settings** and compare it directly — no HMAC needed.

```javascript
// Express route
app.post('/webhook', express.json(), (req, res) => {
  const expected = process.env.WEBHOOK_TOKEN; // whtok_...
  const received = req.headers['x-webhook-token'];

  if (expected !== received) {
    return res.status(401).send('Invalid webhook token');
  }

  console.log('Verified webhook:', req.body.event_type);
  res.sendStatus(200);
});
```

---

## 6. Integration flow

1. Create the payment server-side with `POST /api/v1/payments`.
2. Store `payment_id` against your `order_id`.
3. Redirect the customer to `payment_link_url`.
4. Treat the webhook — not the browser return URL — as the source of truth for payment status.
5. Verify every webhook (signature or token) before acting on it, respond `2xx` fast, and process asynchronously.
6. Make handling idempotent, keyed on `payment_id`, since webhooks can be resent.

---

### Notes on this document

- The source dashboard offers PHP and Golang tabs for both verification examples; only the Node.js variants were present in the captured content.
- Endpoints beyond `POST /api/v1/payments` (e.g. fetching payment status, refunds) were not covered in the source.
- Only the sandbox host was documented; confirm the production host separately.
