import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { q, initDb } from "./db.js";
import {
  hashPassword, verifyPassword, signToken,
  setAuthCookie, clearAuthCookie, requireAuth,
} from "./auth.js";

const app = express();
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: CLIENT_URL, credentials: true }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

/* ---------- catalog: popular worldwide services, with tiers (USD) ---------- */
const m = (label, price, cycle = "monthly") => ({ label, price, cycle });
const CATALOG = [
  { name: "Netflix", category: "Streaming", color: "#E50914", plans: [m("Standard with ads", 6.99), m("Standard", 15.49), m("Premium", 22.99)] },
  { name: "Disney+", category: "Streaming", color: "#113CCF", plans: [m("Basic with ads", 9.99), m("Premium", 15.99)] },
  { name: "Max (HBO)", category: "Streaming", color: "#5B2E91", plans: [m("With ads", 9.99), m("Ad-Free", 16.99), m("Ultimate", 20.99)] },
  { name: "Amazon Prime Video", category: "Streaming", color: "#00A8E1", plans: [m("Monthly", 8.99)] },
  { name: "Hulu", category: "Streaming", color: "#1CE783", plans: [m("With ads", 7.99), m("No ads", 17.99)] },
  { name: "Apple TV+", category: "Streaming", color: "#000000", plans: [m("Monthly", 9.99)] },
  { name: "Paramount+", category: "Streaming", color: "#0064FF", plans: [m("Essential", 5.99), m("Premium", 11.99)] },
  { name: "Peacock", category: "Streaming", color: "#000000", plans: [m("Premium", 5.99), m("Premium Plus", 11.99)] },
  { name: "YouTube Premium", category: "Streaming", color: "#FF0000", plans: [m("Individual", 13.99), m("Family", 22.99), m("Student", 7.99)] },
  { name: "Twitch", category: "Streaming", color: "#9146FF", plans: [m("Tier 1 sub", 4.99)] },
  { name: "Spotify", category: "Music", color: "#1DB954", plans: [m("Individual", 11.99), m("Duo", 16.99), m("Family", 19.99), m("Student", 5.99)] },
  { name: "Apple Music", category: "Music", color: "#FA243C", plans: [m("Individual", 10.99), m("Family", 16.99), m("Student", 5.99)] },
  { name: "YouTube Music", category: "Music", color: "#FF0000", plans: [m("Individual", 10.99), m("Family", 16.99)] },
  { name: "Tidal", category: "Music", color: "#000000", plans: [m("Individual", 10.99), m("Family", 16.99)] },
  { name: "Amazon Music Unlimited", category: "Music", color: "#25D1DA", plans: [m("Individual", 9.99), m("Family", 16.99)] },
  { name: "ChatGPT", category: "Software", color: "#10A37F", plans: [m("Plus", 20), m("Pro", 200)] },
  { name: "Claude", category: "Software", color: "#D97757", plans: [m("Pro", 20), m("Max 5x", 100), m("Max 20x", 200)] },
  { name: "Microsoft 365", category: "Software", color: "#D83B01", plans: [m("Personal", 6.99), m("Family", 9.99)] },
  { name: "Adobe Creative Cloud", category: "Software", color: "#FA0F00", plans: [m("Photography", 9.99), m("Single App", 22.99), m("All Apps", 59.99)] },
  { name: "Notion", category: "Software", color: "#000000", plans: [m("Plus", 10), m("Business", 15)] },
  { name: "Canva", category: "Software", color: "#00C4CC", plans: [m("Pro", 14.99), m("Teams", 10)] },
  { name: "Figma", category: "Software", color: "#F24E1E", plans: [m("Professional", 12), m("Organization", 45)] },
  { name: "GitHub", category: "Software", color: "#181717", plans: [m("Pro", 4), m("Team", 4)] },
  { name: "1Password", category: "Software", color: "#0094F5", plans: [m("Individual", 2.99), m("Families", 4.99)] },
  { name: "Grammarly", category: "Software", color: "#15C39A", plans: [m("Premium", 12)] },
  { name: "LinkedIn Premium", category: "Software", color: "#0A66C2", plans: [m("Career", 29.99), m("Business", 59.99)] },
  { name: "iCloud+", category: "Cloud", color: "#3693F3", plans: [m("50 GB", 0.99), m("200 GB", 2.99), m("2 TB", 9.99)] },
  { name: "Google One", category: "Cloud", color: "#4285F4", plans: [m("Basic 100 GB", 1.99), m("Standard 200 GB", 2.99), m("Premium 2 TB", 9.99)] },
  { name: "Dropbox", category: "Cloud", color: "#0061FF", plans: [m("Plus", 11.99), m("Professional", 19.99)] },
  { name: "Xbox Game Pass", category: "Gaming", color: "#107C10", plans: [m("Core", 9.99), m("Standard", 14.99), m("Ultimate", 19.99)] },
  { name: "PlayStation Plus", category: "Gaming", color: "#0070D1", plans: [m("Essential", 9.99), m("Extra", 14.99), m("Premium", 17.99)] },
  { name: "Nintendo Switch Online", category: "Gaming", color: "#E60012", plans: [m("Individual", 3.99), m("Family", 7.99)] },
  { name: "Discord Nitro", category: "Gaming", color: "#5865F2", plans: [m("Basic", 2.99), m("Nitro", 9.99)] },
  { name: "EA Play", category: "Gaming", color: "#FF4747", plans: [m("Standard", 4.99), m("Pro", 14.99)] },
  { name: "Gym membership", category: "Fitness", color: "#f5a623", plans: [m("Standard", 39.99)] },
  { name: "Apple Fitness+", category: "Fitness", color: "#A2FC4E", plans: [m("Monthly", 9.99)] },
  { name: "Strava", category: "Fitness", color: "#FC4C02", plans: [m("Subscription", 11.99)] },
  { name: "Peloton App", category: "Fitness", color: "#000000", plans: [m("App One", 12.99), m("App+", 24)] },
  { name: "Calm", category: "Fitness", color: "#2B5CE6", plans: [m("Premium", 14.99)] },
  { name: "Headspace", category: "Fitness", color: "#F47D31", plans: [m("Monthly", 12.99)] },
  { name: "The New York Times", category: "News", color: "#000000", plans: [m("Basic", 4.25), m("All Access", 6.25)] },
  { name: "Audible", category: "News", color: "#F8991C", plans: [m("Plus", 7.95), m("Premium", 14.95)] },
];
app.get("/api/catalog", (_req, res) => res.json(CATALOG));

/* ---------- auth (no email verification) ---------- */
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password || password.length < 6)
      return res.status(400).json({ error: "Email and a password of at least 6 characters are required" });
    const [existing] = await q("SELECT id FROM users WHERE email = $1", [email]);
    if (existing) return res.status(409).json({ error: "This email is already registered" });

    const hash = await hashPassword(password);
    const [row] = await q(
      "INSERT INTO users (email, password_hash) VALUES ($1,$2) RETURNING id, email", [email, hash]);
    const safe = { id: Number(row.id), email: row.email };
    const token = signToken(safe);
    setAuthCookie(res, token);
    res.json({ user: safe, token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error during registration" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const [user] = await q("SELECT * FROM users WHERE email = $1", [email]);
    if (!user || !(await verifyPassword(password, user.password_hash)))
      return res.status(401).json({ error: "Invalid email or password" });
    const safe = { id: Number(user.id), email: user.email };
    const token = signToken(safe);
    setAuthCookie(res, token);
    res.json({ user: safe, token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error during login" });
  }
});

app.post("/api/auth/logout", (_req, res) => { clearAuthCookie(res); res.json({ ok: true }); });
app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: req.user }));

/* ---------- subscriptions ---------- */
const toClient = (r) => ({
  id: Number(r.id), name: r.name, category: r.category, price: Number(r.price),
  cycle: r.cycle, next: r.next_billing, color: r.color, lastUsed: r.last_used,
});

app.get("/api/subscriptions", requireAuth, async (req, res) => {
  const rows = await q("SELECT * FROM subscriptions WHERE user_id=$1 ORDER BY id DESC", [req.user.id]);
  res.json(rows.map(toClient));
});

app.post("/api/subscriptions", requireAuth, async (req, res) => {
  const { name, category = "Other", price, cycle = "monthly", next, color = "#7c8b99" } = req.body || {};
  if (!name || price == null || !next)
    return res.status(400).json({ error: "name, price and next are required" });
  const [row] = await q(`
    INSERT INTO subscriptions (user_id, name, category, price, cycle, next_billing, color)
    VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [req.user.id, name, category, price, cycle, next, color]);
  res.json(toClient(row));
});

app.put("/api/subscriptions/:id", requireAuth, async (req, res) => {
  const [cur] = await q("SELECT * FROM subscriptions WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  if (!cur) return res.status(404).json({ error: "Subscription not found" });
  const u = { ...cur, ...req.body, next_billing: req.body.next ?? cur.next_billing, last_used: req.body.lastUsed ?? cur.last_used };
  const [row] = await q(`
    UPDATE subscriptions SET name=$1, category=$2, price=$3, cycle=$4, next_billing=$5, color=$6, last_used=$7
    WHERE id=$8 AND user_id=$9 RETURNING *`,
    [u.name, u.category, u.price, u.cycle, u.next_billing, u.color, u.last_used, cur.id, req.user.id]);
  res.json(toClient(row));
});

app.delete("/api/subscriptions/:id", requireAuth, async (req, res) => {
  await q("DELETE FROM subscriptions WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  res.json({ ok: true });
});

/* ---------- stats ---------- */
const monthly = (s) =>
  s.cycle === "yearly" ? s.price / 12 : s.cycle === "weekly" ? s.price * 4.33 : s.price;

app.get("/api/stats", requireAuth, async (req, res) => {
  const subs = (await q("SELECT * FROM subscriptions WHERE user_id=$1", [req.user.id])).map(toClient);
  const totalMonthly = subs.reduce((a, s) => a + monthly(s), 0);
  const byCategory = {};
  subs.forEach((s) => (byCategory[s.category] = (byCategory[s.category] || 0) + monthly(s)));
  const now = Date.now();
  const upcoming = subs
    .map((s) => ({ ...s, daysLeft: Math.ceil((+new Date(s.next) - now) / 86400000) }))
    .filter((s) => s.daysLeft >= 0 && s.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const forgotten = subs.filter((s) => s.lastUsed && (now - +new Date(s.lastUsed)) / 86400000 >= 30);
  res.json({
    totalMonthly: +totalMonthly.toFixed(2),
    totalYearly: +(totalMonthly * 12).toFixed(2),
    count: subs.length,
    byCategory: Object.entries(byCategory).map(([name, value]) => ({ name, value: +value.toFixed(2) })),
    upcoming, forgotten,
    wastedMonthly: +forgotten.reduce((a, s) => a + monthly(s), 0).toFixed(2),
  });
});

const PORT = process.env.PORT || 4000;
initDb()
  .then(() => app.listen(PORT, () => console.log(`SubManager API -> http://localhost:${PORT}`)))
  .catch((e) => { console.error("Failed to connect to the database:", e.message); process.exit(1); });
