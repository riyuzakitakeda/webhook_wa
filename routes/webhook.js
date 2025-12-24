const express = require("express");
const router = express.Router();

const http = require("http");
const https = require("https");

function postJson(urlString, payload) {
  try {
    const url = new URL(urlString);
    const body = JSON.stringify(payload);

    const transport = url.protocol === "https:" ? https : http;

    const req = transport.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || (url.protocol === "https:" ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        // Drain response to avoid socket hangups
        res.on("data", () => {});
        res.on("end", () => {
          console.log("✅ Data sent to n8n:", res.statusCode);
        });
      }
    );

    req.on("error", (error) => {
      console.error("❌ Error sending to n8n:", error.message);
    });

    req.write(body);
    req.end();
  } catch (error) {
    console.error("❌ Invalid n8n URL:", error.message);
  }
}

router.get("/", (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "my_verify_token";

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verified");
    return res.status(200).send(challenge);
  }

  res.sendStatus(403);
});

router.post("/", (req, res) => {
  const body = req.body;

  // 1️⃣ Validasi object
  if (body.object !== "whatsapp_business_account") {
    return res.sendStatus(404);
  }

  // 2️⃣ Ambil data pesan
  const entry = body.entry?.[0];
  const change = entry?.changes?.[0];
  const value = change?.value;

  if (!value || change.field !== "messages") {
    return res.sendStatus(200);
  }

  const message = value.messages?.[0];
  if (!message) {
    return res.sendStatus(200);
  }

  // 3️⃣ Validasi jenis pesan
  if (message.type !== "text") {
    console.log("Non-text message ignored");
    return res.sendStatus(200);
  }

  // 4️⃣ Ambil data penting
  const from = message.from;
  const text = message.text.body;
  const waId = value.contacts?.[0]?.wa_id;

  console.log("📩 Incoming WhatsApp Message");
  console.log({
    from,
    waId,
    text,
  });

  // 👉 Kirim ke n8n webhook
  const webhookData = {
    from,
    waId,
    text,
    timestamp: message.timestamp,
    messageId: message.id,
    rawBody: body
  };

  postJson("http://localhost:5678/webhook-test/whatsapp", webhookData);

  res.sendStatus(200);
});

module.exports = router;
