require("dotenv").config();
const express = require("express");
const verifySignature = require("./utils/verifySignature");

const app = express();

// RAW body diperlukan untuk signature validation
app.use(
  express.json({
    // verify: (req, res, buf) => {
    //   verifySignature(req, res, buf);
    // },
  })
);

// Route
const webhookRoutes = require("./routes/webhook");
app.use("/webhook", webhookRoutes);

// Error handler (e.g., signature validation failures)
app.use((err, req, res, next) => {
  const status = err?.statusCode || 500;
  const message = status === 500 ? "Internal Server Error" : err.message;

  if (status !== 500) {
    console.error("Request rejected:", err.code || err.message);
  } else {
    console.error(err);
  }

  if (res.headersSent) return next(err);
  return res.status(status).json({ error: message });
});

app.listen(process.env.PORT, () => {
  console.log(`Webhook server running on port ${process.env.PORT}`);
});
