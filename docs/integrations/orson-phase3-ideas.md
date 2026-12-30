# Orson AI Phase 3 Integration Ideas

Saved future ideas from the Orson AI capability audit. Neither integration is active yet; build each once external account or hardware prerequisites are ready.

## 1. WhatsApp Logging and Q&A Bridge

### Goal
Let pond technicians log daily readings (text, voice note, or paper-log photo) and ask Orson quick questions directly from WhatsApp without opening the Shrimply app.

### Technician Flow
1. Technician messages a dedicated Shrimply WhatsApp number (for example: "Kolam A1 DO pagi 4.5, pH 7.8, suhu 30" or a voice note).
2. Orson parses the message and replies with a short draft summary plus native WhatsApp interactive buttons: **Simpan** and **Batal**.
3. Tapping **Simpan** commits the entry through `confirmOrsonOperation` and confirms saved status.
4. General questions and field photos route through `askOrson` with the user's existing pond permissions.

### Architecture
- **Channel:** Official Meta WhatsApp Cloud API (dedicated business phone number, no unofficial clients).
- **Identity & Security:** One-time 6-digit phone verification inside Shrimply settings that maps the WhatsApp number to `(uid, companyId)` and enforces the same role and enterprise block permissions used in the app.
- **Webhook:** Firebase HTTPS Function (`whatsappWebhook`) verifying Meta's webhook signature, transcribing voice notes, calling existing `askOrson` / `executeOrsonAction`, and dispatching interactive button replies.
- **Cost profile:** User-initiated replies inside Meta's 24-hour customer service window are free on WhatsApp Cloud API. Proactive outbound template messages (such as a pushed 06:00 AM daily brief) carry Meta's standard per-template fee.

### Prerequisites Before Building
- Verified Meta Business Manager account and dedicated WhatsApp Cloud API phone number.
- Webhook secret and permanent system-user access token stored in Firebase Secrets.

---

## 2. IoT Sensor and Auto-Feeder Ingestion

### Goal
Ingest continuous dissolved oxygen, pH, temperature, salinity, and auto-feeder data from third-party pond hardware so Orson can detect real pre-dawn DO crashes and feed anomalies automatically.

### Architecture
1. **Scoped Ingestion Endpoint (`POST` Firebase Function):**
   - Per-company API key managed in Shrimply settings, mapping each `deviceId` to an authorized `pondId`.
   - Standard JSON payload: `{ deviceId, timestamp, doMgL, ph, temperatureC, salinityPpt, feedKg, batteryPct }`.
2. **Telemetry Storage + Daily Rollup:**
   - Store 15 to 30 minute raw readings in a daily telemetry subcollection (`companies/{companyId}/ponds/{pondId}/sensorTelemetry/{dateKey}`) to avoid bloating the main pond document.
   - Roll up morning/evening values, true 24-hour minimum DO, and auto-feeder totals into Shrimply records tagged with `source: "iot"`, never silently overwriting manual technician edits.
3. **Orson & Proactive Alerts:**
   - Feed live readings into `riskEngine.js` and proactive notifications so critical 03:00 AM DO drops alert technicians immediately.
   - Surface a "Live sensor" badge and 24-hour DO curve on Pond Details and inside Orson's inline DO chart.

### Prerequisites Before Building
- One target pilot farm or hardware vendor (for example JALA, OxyGuard, LoRaWAN/SenseCAP, or ESP32 gateway) to align exact webhook payload, auth headers, and calibration rules.
