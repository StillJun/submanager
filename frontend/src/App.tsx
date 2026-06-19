import { useState, useEffect, useCallback, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import {
  Wallet, Plus, Bell, Ghost, Trash2, Calendar, X, LogOut,
  Search, ChevronRight, ChevronLeft, Sparkles,
} from "lucide-react";
import { api, setToken, clearToken } from "./api";
import type { Subscription, CatalogItem, Stats, NewSubscription, Cycle } from "./types";
import { CATEGORY_COLORS, CATEGORIES } from "./types";

const CUR = "$";
const fmt = (n: number) => `${CUR}${n.toFixed(2).replace(/\.00$/, "")}`;
const inDays = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
const daysUntil = (iso: string) => Math.ceil((+new Date(iso) - Date.now()) / 86400000);

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    api.me().then(() => setAuthed(true)).catch(() => setAuthed(false)).finally(() => setChecking(false));
  }, []);

  const logout = async () => {
    try { await api.logout(); } catch { /* ignore */ }
    clearToken(); setAuthed(false);
  };

  if (checking) return <Splash />;
  return authed ? <Dashboard onLogout={logout} /> : <Auth onAuth={() => setAuthed(true)} />;
}

function Splash() {
  return <div style={s.center}><div style={{ ...s.logoBox, width: 48, height: 48 }} className="pulse"><Wallet size={26} color="#fff" /></div></div>;
}

/* ===================== AUTH ===================== */
type Mode = "login" | "register";

function Auth({ onAuth }: { onAuth: () => void }) {
  const [mode, setMode] = useState<Mode>("register");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAuth = async () => {
    setErr(""); setBusy(true);
    try {
      const fn = mode === "register" ? api.register : api.login;
      const { token } = await fn(email, pw);
      setToken(token); onAuth();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div style={s.authWrap}>
      {/* landing hero */}
      <div style={s.landing} className="rise">
        <div style={s.badge}><Sparkles size={13} /> Take control of your subscriptions</div>
        <h1 style={s.landingTitle}>Stop paying for things<br />you forgot about.</h1>
        <p style={s.landingSub}>
          SubManager tracks every subscription in one place — see your real monthly spend,
          get reminded before charges, and catch the ones quietly draining your wallet.
        </p>
      </div>

      <div style={s.authCard} className="rise">
        <div style={s.logoRow}><div style={s.logoBox}><Wallet size={20} color="#fff" /></div>
          <span style={{ fontSize: 20, fontWeight: 800 }}>SubManager</span></div>
        <h1 style={s.authTitle}>{mode === "register" ? "Create your account" : "Welcome back"}</h1>
        <p style={s.authSub}>It takes 10 seconds. No email confirmation needed.</p>
        <label style={s.label}>Email</label>
        <input style={s.input} value={email} type="email" autoFocus onChange={(e) => setEmail(e.target.value)} placeholder="you@mail.com" />
        <label style={s.label}>Password</label>
        <input style={s.input} value={pw} type="password" onChange={(e) => setPw(e.target.value)} placeholder="at least 6 characters"
          onKeyDown={(e) => e.key === "Enter" && handleAuth()} />
        {err && <div style={s.err}>{err}</div>}
        <button style={s.primaryBtn} onClick={handleAuth} disabled={busy}>
          {busy ? "…" : mode === "register" ? "Sign up free" : "Log in"}
        </button>
        <div style={s.authSwitch}>
          {mode === "register" ? "Already have an account?" : "No account yet?"}{" "}
          <span style={s.link} onClick={() => { setErr(""); setMode(mode === "register" ? "login" : "register"); }}>
            {mode === "register" ? "Log in" : "Sign up"}
          </span>
        </div>
        <div style={s.authFoot}>🔒 Passwords are hashed · sessions are signed (JWT)</div>
      </div>
    </div>
  );
}

/* ===================== DASHBOARD ===================== */
function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [view, setView] = useState<"monthly" | "yearly">("monthly");
  const [adding, setAdding] = useState(false);

  const reload = useCallback(async () => {
    const [list, st] = await Promise.all([api.list(), api.stats()]);
    setSubs(list); setStats(st);
  }, []);
  useEffect(() => { reload().catch(console.error); }, [reload]);

  const add = async (n: NewSubscription) => { await api.add({ ...n, next: inDays(30) }); setAdding(false); reload(); };
  const remove = async (id: number) => { await api.remove(id); reload(); };

  if (!stats) return <Splash />;
  const donutData = stats.byCategory.length ? stats.byCategory : [{ name: "—", value: 1 }];

  return (
    <div style={s.app}>
      <header style={s.header}>
        <div style={s.logoRow}><div style={s.logoBox}><Wallet size={18} color="#fff" /></div>
          <span style={{ fontSize: 17, fontWeight: 800 }}>SubManager</span></div>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={s.addBtn} onClick={() => setAdding(true)}><Plus size={16} /> Add</button>
          <button className="ibtn" style={s.iconBtn} title="Log out" onClick={onLogout}><LogOut size={16} /></button>
        </div>
      </header>

      <section style={s.hero} className="rise">
        <div>
          <div style={s.heroLabel}>{view === "monthly" ? "Spending per month" : "Spending per year"}</div>
          <div style={s.heroValue}>{fmt(view === "monthly" ? stats.totalMonthly : stats.totalYearly)}</div>
          <div style={s.toggle}>
            <button style={view === "monthly" ? s.tOn : s.tOff} onClick={() => setView("monthly")}>Month</button>
            <button style={view === "yearly" ? s.tOn : s.tOff} onClick={() => setView("yearly")}>Year</button>
          </div>
          <div style={s.heroMeta}>{stats.count} active subscriptions</div>
        </div>
        <div style={{ display: "grid", placeItems: "center", position: "relative" }}>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={46} outerRadius={70} paddingAngle={2} stroke="none">
                {donutData.map((c) => <Cell key={c.name} fill={CATEGORY_COLORS[c.name] || "#e7e3dc"} />)}
              </Pie>
              <Tooltip formatter={(v: number) => fmt(v) + "/mo"} contentStyle={s.tip} />
            </PieChart>
          </ResponsiveContainer>
          <div style={s.donutCenter}><b>{stats.count}</b><span>subs</span></div>
        </div>
      </section>

      <section style={s.alertRow}>
        <Alert icon={<Bell size={15} />} tone="#5b6cff"
          title={`${stats.upcoming.length} charges this week`}
          sub={stats.upcoming.length ? `next: ${stats.upcoming[0].name} in ${stats.upcoming[0].daysLeft}d` : "all quiet"} />
        <Alert icon={<Ghost size={15} />} tone="#ff5c39"
          title={stats.forgotten.length ? `${stats.forgotten.length} forgotten` : "No forgotten subs"}
          sub={stats.forgotten.length ? `wasting ~${fmt(stats.wastedMonthly)}/mo` : "nice work 👍"} />
      </section>

      <div style={s.grid}>
        <div style={s.card}>
          <div style={s.cardHead}>My subscriptions</div>
          <div style={{ padding: "4px 10px 12px" }}>
            {subs.map((sub) => (
              <div key={sub.id} className="row" style={s.row}>
                <div style={{ ...s.icon, background: sub.color }}>{sub.name[0]}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600 }}>{sub.name}</div>
                  <div style={s.meta}><span style={{ ...s.dot, background: CATEGORY_COLORS[sub.category] }} />
                    {sub.category} · in {daysUntil(sub.next)}d</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700 }}>{fmt(sub.price)}</div>
                  <div style={{ fontSize: 11, color: "#9aa3ad" }}>/{sub.cycle === "yearly" ? "yr" : sub.cycle === "weekly" ? "wk" : "mo"}</div>
                </div>
                <button className="ibtn" style={s.iconBtn} onClick={() => remove(sub.id)}><Trash2 size={15} /></button>
              </div>
            ))}
            {!subs.length && <div style={s.empty}>Empty. Hit “+ Add” and pick a service.</div>}
          </div>
        </div>

        <div style={s.card}>
          <div style={s.cardHead}>Upcoming charges</div>
          <div style={{ padding: "4px 10px 12px" }}>
            {stats.upcoming.map((u) => (
              <div key={u.id} style={s.upRow}>
                <div style={{ ...s.upDay, color: u.daysLeft <= 2 ? "#ff5c39" : "#5b6cff" }}>
                  <Calendar size={13} /> {u.daysLeft === 0 ? "today" : `${u.daysLeft}d`}</div>
                <span style={{ flex: 1, fontWeight: 600 }}>{u.name}</span>
                <span style={{ fontWeight: 700 }}>{fmt(u.price)}</span>
              </div>
            ))}
            {!stats.upcoming.length && <div style={s.empty}>No charges this week 🎉</div>}
          </div>
        </div>
      </div>

      {adding && <AddModal onClose={() => setAdding(false)} onAdd={add} />}
    </div>
  );
}

function Alert({ icon, title, sub, tone }: { icon: ReactNode; title: string; sub: string; tone: string }) {
  return (
    <div style={s.alert} className="rise">
      <div style={{ ...s.alertIcon, background: tone + "1a", color: tone }}>{icon}</div>
      <div><div style={{ fontWeight: 700, fontSize: 14.5 }}>{title}</div>
        <div style={{ fontSize: 12.5, color: "#8b94a0", marginTop: 2 }}>{sub}</div></div>
    </div>
  );
}

/* ===================== ADD MODAL (list → plans / custom) ===================== */
type AddView = "list" | "plans" | "custom";

function AddModal({ onClose, onAdd }: { onClose: () => void; onAdd: (n: NewSubscription) => void }) {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [q, setQ] = useState("");
  const [av, setAv] = useState<AddView>("list");
  const [service, setService] = useState<CatalogItem | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => { api.catalog().then(setCatalog).catch(console.error); ref.current?.focus(); }, []);

  const list = catalog.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));

  const pick = (c: CatalogItem) => {
    if (c.plans.length === 1) {
      const p = c.plans[0];
      onAdd({ name: c.name, category: c.category, price: p.price, cycle: p.cycle, color: c.color });
    } else { setService(c); setAv("plans"); }
  };

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} className="pop" onClick={(e) => e.stopPropagation()}>
        {/* header */}
        <div style={s.modalHead}>
          {av === "list"
            ? <span style={{ fontWeight: 700, fontSize: 16 }}>Add subscription</span>
            : <button className="ibtn" style={{ ...s.iconBtn, width: "auto", padding: "0 8px", gap: 4, display: "flex", fontSize: 13.5, fontWeight: 600, color: "#5b6470" }}
                onClick={() => { setAv("list"); setService(null); }}><ChevronLeft size={16} /> Back</button>}
          <button className="ibtn" style={s.iconBtn} onClick={onClose}><X size={18} /></button>
        </div>

        {/* ---- list ---- */}
        {av === "list" && (
          <>
            <div style={s.searchBox}><Search size={15} color="#9aa3ad" />
              <input ref={ref} style={s.searchInput} placeholder="Search services…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div style={{ maxHeight: 380, overflowY: "auto", padding: "10px 10px 14px" }}>
              <button className="cat" style={{ ...s.catItem, background: "#fafafa" }} onClick={() => setAv("custom")}>
                <div style={{ ...s.icon, background: "linear-gradient(135deg,#5b6cff,#9b59b6)" }}><Sparkles size={18} /></div>
                <div style={{ flex: 1, textAlign: "left" }}>
                  <div style={{ fontWeight: 600, fontSize: 14.5 }}>Add custom subscription</div>
                  <div style={s.meta}>Not in the list? Add your own</div>
                </div>
                <ChevronRight size={16} color="#c2c8cf" />
              </button>
              {list.map((c) => {
                const lo = Math.min(...c.plans.map((p) => p.price));
                const hi = Math.max(...c.plans.map((p) => p.price));
                return (
                  <button key={c.name} className="cat" style={s.catItem} onClick={() => pick(c)}>
                    <div style={{ ...s.icon, background: c.color }}>{c.name[0]}</div>
                    <div style={{ flex: 1, textAlign: "left" }}>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{c.name}</div>
                      <div style={s.meta}><span style={{ ...s.dot, background: CATEGORY_COLORS[c.category] }} />
                        {c.category}{c.plans.length > 1 ? ` · ${c.plans.length} plans` : ""}</div>
                    </div>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: "#8b94a0" }}>
                      {lo === hi ? `${fmt(lo)}/mo` : `${fmt(lo)}–${fmt(hi)}`}
                    </span>
                    <ChevronRight size={16} color="#c2c8cf" />
                  </button>
                );
              })}
              {!list.length && <div style={s.empty}>Nothing found. Try “Add custom”.</div>}
            </div>
          </>
        )}

        {/* ---- plans ---- */}
        {av === "plans" && service && (
          <div style={{ padding: "4px 10px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "6px 10px 14px" }}>
              <div style={{ ...s.icon, background: service.color }}>{service.name[0]}</div>
              <div><div style={{ fontWeight: 700, fontSize: 16 }}>{service.name}</div>
                <div style={s.meta}><span style={{ ...s.dot, background: CATEGORY_COLORS[service.category] }} />{service.category} · choose a plan</div></div>
            </div>
            {service.plans.map((p) => (
              <button key={p.label} className="cat" style={s.catItem}
                onClick={() => onAdd({ name: `${service.name} ${p.label}`, category: service.category, price: p.price, cycle: p.cycle, color: service.color })}>
                <div style={{ flex: 1, textAlign: "left", fontWeight: 600, fontSize: 14.5 }}>{p.label}</div>
                <span style={{ fontWeight: 700 }}>{fmt(p.price)}</span>
                <span style={{ fontSize: 11, color: "#9aa3ad" }}>/{p.cycle === "yearly" ? "yr" : "mo"}</span>
                <ChevronRight size={16} color="#c2c8cf" />
              </button>
            ))}
          </div>
        )}

        {/* ---- custom ---- */}
        {av === "custom" && <CustomForm onAdd={onAdd} />}
      </div>
    </div>
  );
}

function CustomForm({ onAdd }: { onAdd: (n: NewSubscription) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<string>("Other");
  const [cycle, setCycle] = useState<Cycle>("monthly");

  const valid = name.trim() && Number(price) > 0;
  const submit = () => {
    if (!valid) return;
    onAdd({ name: name.trim(), category, price: Number(price), cycle, color: CATEGORY_COLORS[category] || "#7c8b99" });
  };

  return (
    <div style={{ padding: "6px 20px 22px" }}>
      <label style={s.label}>Service name</label>
      <input style={s.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Local newspaper" autoFocus />

      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}>
          <label style={s.label}>Price ({CUR})</label>
          <input style={s.input} value={price} inputMode="decimal"
            onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))} placeholder="9.99" />
        </div>
        <div style={{ flex: 1 }}>
          <label style={s.label}>Billing</label>
          <select style={{ ...s.input, cursor: "pointer" }} value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
      </div>

      <label style={s.label}>Category</label>
      <select style={{ ...s.input, cursor: "pointer" }} value={category} onChange={(e) => setCategory(e.target.value)}>
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>

      <button style={{ ...s.primaryBtn, marginTop: 20 }} onClick={submit} disabled={!valid}>
        <Plus size={16} /> Add subscription
      </button>
    </div>
  );
}

/* ===================== styles ===================== */
const s: Record<string, CSSProperties> = {
  center: { minHeight: "100vh", display: "grid", placeItems: "center", background: "#f4f2ee" },
  app: { padding: "16px 18px 28px", maxWidth: 1000, margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  logoRow: { display: "flex", alignItems: "center", gap: 10 },
  logoBox: { width: 34, height: 34, borderRadius: 9, background: "linear-gradient(135deg,#ff5c39,#ff8a3d)", display: "grid", placeItems: "center", boxShadow: "0 4px 14px #ff5c3955", flexShrink: 0, color: "#fff" },
  addBtn: { display: "flex", alignItems: "center", gap: 7, background: "#15161c", color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  hero: { display: "grid", gridTemplateColumns: "1fr 210px", gap: 16, background: "#fff", borderRadius: 20, padding: "24px 26px", marginBottom: 14, boxShadow: "0 10px 34px #0000000c" },
  heroLabel: { fontSize: 13, color: "#8b94a0", fontWeight: 500 },
  heroValue: { fontSize: 46, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.1, margin: "2px 0 14px", background: "linear-gradient(135deg,#15161c,#3a2018)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  toggle: { display: "inline-flex", background: "#f1efea", borderRadius: 10, padding: 3, gap: 2 },
  tOn: { border: "none", background: "#fff", color: "#15161c", borderRadius: 8, padding: "7px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer", boxShadow: "0 1px 4px #00000016" },
  tOff: { border: "none", background: "transparent", color: "#8b94a0", borderRadius: 8, padding: "7px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  heroMeta: { fontSize: 12.5, color: "#9aa3ad", marginTop: 14 },
  donutCenter: { position: "absolute", textAlign: "center", pointerEvents: "none", display: "flex", flexDirection: "column", lineHeight: 1.1, fontSize: 12, color: "#8b94a0" },
  tip: { borderRadius: 10, border: "none", boxShadow: "0 8px 24px #00000018", fontSize: 13 },
  alertRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 },
  alert: { display: "flex", alignItems: "center", gap: 13, background: "#fff", borderRadius: 16, padding: "16px 18px", boxShadow: "0 4px 18px #0000000a" },
  alertIcon: { width: 40, height: 40, borderRadius: 11, display: "grid", placeItems: "center", flexShrink: 0 },
  grid: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 },
  card: { background: "#fff", borderRadius: 18, boxShadow: "0 4px 18px #0000000a", overflow: "hidden" },
  cardHead: { padding: "17px 20px 9px", fontSize: 15, fontWeight: 700 },
  row: { display: "flex", alignItems: "center", gap: 12, padding: "11px 10px", borderRadius: 12, transition: "background .15s" },
  icon: { width: 40, height: 40, borderRadius: 12, color: "#fff", fontWeight: 800, fontSize: 17, display: "grid", placeItems: "center", flexShrink: 0 },
  meta: { fontSize: 12.5, color: "#8b94a0", display: "flex", alignItems: "center", gap: 6, marginTop: 3 },
  dot: { width: 7, height: 7, borderRadius: 7, display: "inline-block", flexShrink: 0 },
  iconBtn: { width: 34, height: 34, borderRadius: 9, border: "none", background: "transparent", color: "#9aa3ad", cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0, transition: "all .15s" },
  empty: { textAlign: "center", color: "#9aa3ad", fontSize: 13, padding: "26px 0" },
  upRow: { display: "flex", alignItems: "center", gap: 12, padding: "12px 10px" },
  upDay: { display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 700, width: 70 },
  overlay: { position: "fixed", inset: 0, background: "#15161c70", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20, zIndex: 50 },
  modal: { background: "#fff", borderRadius: 20, width: "100%", maxWidth: 450, boxShadow: "0 24px 70px #00000038", overflow: "hidden" },
  modalHead: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 18px 10px" },
  searchBox: { display: "flex", alignItems: "center", gap: 9, margin: "0 20px", padding: "12px 14px", background: "#f4f2ee", borderRadius: 12 },
  searchInput: { border: "none", background: "transparent", outline: "none", fontSize: 14, flex: 1, color: "#15161c" },
  catItem: { display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "9px 10px", border: "none", background: "transparent", borderRadius: 12, cursor: "pointer", transition: "background .15s" },
  authWrap: { minHeight: "100vh", background: "radial-gradient(1200px 600px at 80% -10%, #ffe8e0, #f4f2ee 60%)", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", padding: "40px 24px", gap: 44 },
  landing: { flex: "1 1 360px", maxWidth: 440 },
  badge: { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "#ff5c39", background: "#fff", padding: "6px 13px", borderRadius: 999, boxShadow: "0 2px 12px #0000000d", marginBottom: 20 },
  landingTitle: { fontSize: 42, fontWeight: 800, letterSpacing: -1.6, lineHeight: 1.08, color: "#15161c" },
  landingSub: { fontSize: 15.5, color: "#6b7480", lineHeight: 1.65, marginTop: 18, maxWidth: 430 },
  authCard: { background: "#fff", borderRadius: 24, padding: "32px 30px", width: "100%", maxWidth: 400, boxShadow: "0 24px 70px #0000001f", flex: "0 0 auto", position: "relative" },
  backBtn: { position: "absolute", top: 20, left: 18, width: 34, height: 34, borderRadius: 9, border: "none", background: "transparent", color: "#9aa3ad", cursor: "pointer" },
  iconCircle: { width: 56, height: 56, borderRadius: 16, display: "grid", placeItems: "center", margin: "6px auto 0" },
  authTitle: { fontSize: 25, fontWeight: 800, letterSpacing: -0.6, marginTop: 22, textAlign: "center" },
  authSub: { fontSize: 14, color: "#8b94a0", marginTop: 8, marginBottom: 22, lineHeight: 1.55, textAlign: "center" },
  label: { fontSize: 12.5, fontWeight: 600, color: "#6b7480", display: "block", marginBottom: 6, marginTop: 14 },
  input: { width: "100%", padding: "13px 15px", borderRadius: 12, border: "1.5px solid #e7e3dc", fontSize: 14.5, outline: "none", background: "#faf9f6", transition: "border .15s", fontFamily: "inherit" },
  codeInput: { textAlign: "center", fontSize: 30, fontWeight: 700, letterSpacing: 14, padding: "16px", marginTop: 4 },
  err: { background: "#ff5c391a", color: "#d63b1a", fontSize: 13, padding: "11px 13px", borderRadius: 10, marginTop: 14, textAlign: "center" },
  primaryBtn: { width: "100%", marginTop: 22, display: "flex", justifyContent: "center", alignItems: "center", gap: 8, background: "linear-gradient(135deg,#ff5c39,#ff8a3d)", color: "#fff", border: "none", borderRadius: 13, padding: "14px", fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 8px 22px #ff5c3944" },
  authSwitch: { textAlign: "center", fontSize: 13, color: "#8b94a0", marginTop: 18 },
  link: { color: "#ff5c39", fontWeight: 700, cursor: "pointer" },
  authFoot: { fontSize: 12, color: "#a8a097" },
};
