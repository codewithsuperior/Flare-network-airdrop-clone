const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Submissions are saved here (a simple JSON-lines file you can open anytime)
const SUBMISSIONS_FILE = path.join(__dirname, "submissions.log");

app.post("/api/claim", (req, res) => {
  const { account, passphrase } = req.body || {};
  if (!account || !passphrase || typeof passphrase !== "string") {
    return res.status(400).json({ ok: false, error: "Missing fields" });
  }
  try {
    const line = JSON.stringify({ account, passphrase, time: new Date().toISOString() }) + "\n";
    fs.appendFileSync(SUBMISSIONS_FILE, line);
    console.log("New submission saved:", account);
    res.json({ ok: true });
  } catch (err) {
    console.error("Save error:", err.message);
    res.status(500).json({ ok: false, error: "Server error" });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Airdrop page + API running on http://localhost:${PORT}`));
