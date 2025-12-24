const crypto = require("crypto");

function verifySignature(req, res, buf) {
  const signature = req.headers["x-hub-signature-256"];
  if (!signature) {
    const err = new Error("Missing X-Hub-Signature-256 header");
    err.statusCode = 403;
    err.code = "SIGNATURE_MISSING";
    throw err;
  }

  const expectedSignature =
    "sha256=" +
    crypto
      .createHmac("sha256", process.env.META_APP_SECRET)
      .update(buf)
      .digest("hex");

  if (signature !== expectedSignature) {
    const err = new Error("Invalid webhook signature");
    err.statusCode = 403;
    err.code = "SIGNATURE_INVALID";
    throw err;
  }
}

module.exports = verifySignature;
