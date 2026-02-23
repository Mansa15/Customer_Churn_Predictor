import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const API = "http://localhost:5000";

const FIELDS = [
  { key: "monthly_recurring_revenue", label: "MRR ($)", min: 0, max: 5000, step: 10, icon: "💰" },
  { key: "months_subscribed", label: "Months Subscribed", min: 0, max: 60, step: 1, icon: "📅" },
  { key: "logins_last_30_days", label: "Logins (Last 30 Days)", min: 0, max: 100, step: 1, icon: "🔐" },
  { key: "features_used", label: "Features Used", min: 0, max: 20, step: 1, icon: "⚙️" },
  { key: "support_tickets", label: "Support Tickets", min: 0, max: 15, step: 1, icon: "🎫" },
  { key: "nps_score", label: "NPS Score (0–10)", min: 0, max: 10, step: 1, icon: "⭐" },
  { key: "payment_failures", label: "Payment Failures", min: 0, max: 5, step: 1, icon: "❌" },
  { key: "team_size", label: "Team Size", min: 1, max: 50, step: 1, icon: "👥" },
  { key: "integrations_enabled", label: "Integrations Enabled", min: 0, max: 10, step: 1, icon: "🔗" },
  { key: "days_since_last_login", label: "Days Since Last Login", min: 0, max: 90, step: 1, icon: "🕐" },
];

const DEFAULTS = Object.fromEntries(FIELDS.map(f => [f.key, Math.floor((f.min + f.max) / 2)]));

const DEMO_CUSTOMERS = [
  { id: "C001", name: "Acme Corp", monthly_recurring_revenue: 4200, months_subscribed: 36, logins_last_30_days: 5, features_used: 3, support_tickets: 8, nps_score: 3, payment_failures: 2, team_size: 12, integrations_enabled: 1, days_since_last_login: 60 },
  { id: "C002", name: "Bright Labs", monthly_recurring_revenue: 1800, months_subscribed: 14, logins_last_30_days: 45, features_used: 12, support_tickets: 1, nps_score: 9, payment_failures: 0, team_size: 8, integrations_enabled: 6, days_since_last_login: 2 },
  { id: "C003", name: "Neon Ventures", monthly_recurring_revenue: 900, months_subscribed: 7, logins_last_30_days: 2, features_used: 2, support_tickets: 10, nps_score: 2, payment_failures: 3, team_size: 3, integrations_enabled: 0, days_since_last_login: 75 },
  { id: "C004", name: "DataPulse", monthly_recurring_revenue: 3100, months_subscribed: 28, logins_last_30_days: 60, features_used: 17, support_tickets: 0, nps_score: 8, payment_failures: 0, team_size: 20, integrations_enabled: 9, days_since_last_login: 1 },
  { id: "C005", name: "CloudNine SaaS", monthly_recurring_revenue: 500, months_subscribed: 3, logins_last_30_days: 10, features_used: 4, support_tickets: 5, nps_score: 5, payment_failures: 1, team_size: 5, integrations_enabled: 2, days_since_last_login: 20 },
];

const riskColor = (risk) => ({
  High: { bg: "#ff3b3b", text: "#fff", glow: "0 0 20px #ff3b3b55" },
  Medium: { bg: "#f59e0b", text: "#fff", glow: "0 0 20px #f59e0b55" },
  Low: { bg: "#10b981", text: "#fff", glow: "0 0 20px #10b98155" },
}[risk] || { bg: "#666", text: "#fff", glow: "none" });

const probColor = (p) => p >= 0.7 ? "#ff3b3b" : p >= 0.4 ? "#f59e0b" : "#10b981";

const formatFeature = (key) => key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

export default function ChurnPredictor() {
  const [tab, setTab] = useState("single");
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [bulkResult, setBulkResult] = useState(null);
  const [importance, setImportance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [error, setError] = useState(null);

  const predict = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setResult(data);
    } catch {
      setError("Could not connect to backend. Make sure Flask is running on port 5000.");
    }
    setLoading(false);
  };

  const bulkPredict = async () => {
    setBulkLoading(true);
    setError(null);
    setBulkResult(null);
    try {
      const res = await fetch(`${API}/bulk_predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customers: DEMO_CUSTOMERS }),
      });
      const data = await res.json();
      setBulkResult(data.predictions);
    } catch {
      setError("Could not connect to backend.");
    }
    setBulkLoading(false);
  };

  const fetchImportance = async () => {
    try {
      const res = await fetch(`${API}/feature_importance`);
      const data = await res.json();
      setImportance(data.feature_importance);
      setTab("insights");
    } catch {
      setError("Could not fetch feature importance.");
    }
  };

  const pct = result ? Math.round(result.churn_probability * 100) : 0;
  const rc = result ? riskColor(result.risk_level) : null;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080c14",
      color: "#e8eaf0",
      fontFamily: "'DM Mono', 'Courier New', monospace",
      padding: "0",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0d1220; }
        ::-webkit-scrollbar-thumb { background: #2a3550; border-radius: 2px; }
        input[type=range] {
          -webkit-appearance: none; width: 100%; height: 3px;
          background: linear-gradient(to right, #4f7cff var(--val, 50%), #1e2840 var(--val, 50%));
          border-radius: 2px; outline: none; cursor: pointer;
        }
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none; width: 14px; height: 14px;
          background: #4f7cff; border-radius: 50%;
          box-shadow: 0 0 8px #4f7cff99;
        }
        .tab-btn {
          background: transparent; border: none; color: #556; cursor: pointer;
          font-family: 'DM Mono', monospace; font-size: 13px; padding: 10px 20px;
          border-bottom: 2px solid transparent; transition: all 0.2s; letter-spacing: 0.05em;
        }
        .tab-btn.active { color: #4f7cff; border-bottom-color: #4f7cff; }
        .tab-btn:hover { color: #8fa8ff; }
        .predict-btn {
          background: linear-gradient(135deg, #4f7cff, #7c4fff);
          border: none; color: #fff; padding: 14px 36px;
          font-family: 'DM Mono', monospace; font-size: 14px; font-weight: 500;
          letter-spacing: 0.1em; cursor: pointer; border-radius: 4px;
          box-shadow: 0 0 24px #4f7cff44; transition: all 0.2s;
        }
        .predict-btn:hover { transform: translateY(-1px); box-shadow: 0 0 36px #4f7cff66; }
        .predict-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .card {
          background: #0d1220; border: 1px solid #1e2840;
          border-radius: 8px; padding: 20px;
        }
        .gauge-ring {
          transition: stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1);
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.4s ease forwards; }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px var(--glow-color, #4f7cff33); }
          50% { box-shadow: 0 0 40px var(--glow-color, #4f7cff66); }
        }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #1a2235", padding: "20px 40px", display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ fontSize: "22px" }}>📉</div>
        <div>
          <div style={{ fontFamily: "'Syne', sans-serif", fontSize: "20px", fontWeight: 800, letterSpacing: "-0.02em", color: "#fff" }}>
            CHURN<span style={{ color: "#4f7cff" }}>AI</span>
          </div>
          <div style={{ fontSize: "11px", color: "#3a4a6a", letterSpacing: "0.15em" }}>SAAS CUSTOMER INTELLIGENCE</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: "8px" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
          <span style={{ fontSize: "11px", color: "#3a4a6a" }}>MODEL LIVE</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: "1px solid #1a2235", padding: "0 40px", display: "flex", gap: "4px" }}>
        {[["single", "Single Predict"], ["bulk", "Bulk Analysis"], ["insights", "Feature Insights"]].map(([id, label]) => (
          <button key={id} className={`tab-btn ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      <div style={{ padding: "32px 40px", maxWidth: 1100, margin: "0 auto" }}>

        {/* ERROR */}
        {error && (
          <div style={{ background: "#1a0a0a", border: "1px solid #ff3b3b44", borderRadius: 6, padding: "12px 16px", marginBottom: 24, color: "#ff6b6b", fontSize: 13 }}>
            ⚠️ {error}
          </div>
        )}

        {/* ─── SINGLE PREDICT TAB ─── */}
        {tab === "single" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24 }}>
            <div>
              <div style={{ fontSize: 12, color: "#3a4a6a", letterSpacing: "0.15em", marginBottom: 20 }}>CUSTOMER METRICS</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {FIELDS.map(f => {
                  const pctVal = ((form[f.key] - f.min) / (f.max - f.min) * 100).toFixed(1);
                  return (
                    <div key={f.key} className="card" style={{ padding: "16px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <div style={{ fontSize: 11, color: "#4a6a9a", letterSpacing: "0.08em" }}>
                          {f.icon} {f.label}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 500, color: "#a0b4d8" }}>{form[f.key]}</div>
                      </div>
                      <input
                        type="range" min={f.min} max={f.max} step={f.step}
                        value={form[f.key]}
                        style={{ "--val": `${pctVal}%` }}
                        onChange={e => setForm(p => ({ ...p, [f.key]: +e.target.value }))}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#2a3550", marginTop: 4 }}>
                        <span>{f.min}</span><span>{f.max}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 24, display: "flex", gap: 12 }}>
                <button className="predict-btn" onClick={predict} disabled={loading}>
                  {loading ? "ANALYZING..." : "→ PREDICT CHURN"}
                </button>
                <button className="predict-btn" style={{ background: "#1a2235", boxShadow: "none" }} onClick={fetchImportance}>
                  VIEW INSIGHTS
                </button>
              </div>
            </div>

            {/* Result Panel */}
            <div>
              <div style={{ fontSize: 12, color: "#3a4a6a", letterSpacing: "0.15em", marginBottom: 20 }}>PREDICTION OUTPUT</div>
              {!result ? (
                <div className="card" style={{ height: 320, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                  <div style={{ fontSize: 40, opacity: 0.2 }}>📊</div>
                  <div style={{ fontSize: 12, color: "#2a3550", letterSpacing: "0.1em" }}>AWAITING INPUT</div>
                </div>
              ) : (
                <div className="fade-up">
                  {/* Gauge */}
                  <div className="card" style={{ textAlign: "center", marginBottom: 16, padding: "28px 20px" }}>
                    <svg width="160" height="90" viewBox="0 0 160 90" style={{ margin: "0 auto", display: "block" }}>
                      <path d="M 10 80 A 70 70 0 0 1 150 80" fill="none" stroke="#1a2840" strokeWidth="12" strokeLinecap="round" />
                      <path
                        d="M 10 80 A 70 70 0 0 1 150 80"
                        fill="none"
                        stroke={probColor(result.churn_probability)}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray="220"
                        strokeDashoffset={220 - 220 * result.churn_probability}
                        className="gauge-ring"
                        style={{ filter: `drop-shadow(0 0 6px ${probColor(result.churn_probability)})` }}
                      />
                    </svg>
                    <div style={{ marginTop: -10, fontSize: 44, fontFamily: "'Syne', sans-serif", fontWeight: 800, color: probColor(result.churn_probability) }}>
                      {pct}%
                    </div>
                    <div style={{ fontSize: 11, color: "#3a4a6a", letterSpacing: "0.15em" }}>CHURN PROBABILITY</div>

                    <div style={{
                      marginTop: 16, display: "inline-block",
                      padding: "6px 20px", borderRadius: 3,
                      background: rc.bg, color: rc.text,
                      fontSize: 12, letterSpacing: "0.15em", fontWeight: 500,
                      boxShadow: rc.glow,
                    }}>
                      {result.risk_level.toUpperCase()} RISK
                    </div>
                  </div>

                  {/* Top Factors */}
                  <div className="card">
                    <div style={{ fontSize: 11, color: "#3a4a6a", letterSpacing: "0.15em", marginBottom: 14 }}>TOP CHURN FACTORS</div>
                    {result.top_factors.map((f, i) => (
                      <div key={f.feature} style={{ marginBottom: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 5, color: "#6a8aaa" }}>
                          <span>{formatFeature(f.feature)}</span>
                          <span style={{ color: "#a0b4d8" }}>{(f.importance * 100).toFixed(1)}%</span>
                        </div>
                        <div style={{ height: 3, background: "#1a2840", borderRadius: 2 }}>
                          <div style={{
                            height: "100%", width: `${f.importance * 100 * 3}%`,
                            background: `hsl(${220 - i * 30}, 70%, 60%)`,
                            borderRadius: 2, maxWidth: "100%",
                            boxShadow: `0 0 6px hsl(${220 - i * 30}, 70%, 60%)`
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── BULK ANALYSIS TAB ─── */}
        {tab === "bulk" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 700 }}>Bulk Customer Analysis</div>
                <div style={{ fontSize: 12, color: "#3a4a6a", marginTop: 4 }}>Run churn prediction across your full customer base</div>
              </div>
              <button className="predict-btn" onClick={bulkPredict} disabled={bulkLoading}>
                {bulkLoading ? "ANALYZING..." : `→ ANALYZE ${DEMO_CUSTOMERS.length} CUSTOMERS`}
              </button>
            </div>

            {/* Preview Table */}
            <div className="card" style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, color: "#3a4a6a", letterSpacing: "0.15em", marginBottom: 16 }}>DEMO CUSTOMER DATASET</div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #1e2840" }}>
                      {["Name", "MRR", "Months", "Logins", "Tickets", "NPS", "Pay Failures"].map(h => (
                        <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "#3a4a6a", fontWeight: 400, letterSpacing: "0.1em", fontSize: 10 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DEMO_CUSTOMERS.map(c => (
                      <tr key={c.id} style={{ borderBottom: "1px solid #111827" }}>
                        <td style={{ padding: "10px 12px", color: "#a0b4d8" }}>{c.name}</td>
                        <td style={{ padding: "10px 12px" }}>${c.monthly_recurring_revenue}</td>
                        <td style={{ padding: "10px 12px" }}>{c.months_subscribed}</td>
                        <td style={{ padding: "10px 12px" }}>{c.logins_last_30_days}</td>
                        <td style={{ padding: "10px 12px" }}>{c.support_tickets}</td>
                        <td style={{ padding: "10px 12px" }}>{c.nps_score}</td>
                        <td style={{ padding: "10px 12px" }}>{c.payment_failures}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Results */}
            {bulkResult && (
              <div className="fade-up">
                <div style={{ fontSize: 11, color: "#3a4a6a", letterSpacing: "0.15em", marginBottom: 16 }}>RESULTS — SORTED BY RISK</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {bulkResult.map(c => {
                    const rc2 = riskColor(c.risk_level);
                    const pct2 = Math.round(c.churn_probability * 100);
                    return (
                      <div key={c.id} className="card" style={{ display: "flex", alignItems: "center", gap: 20, padding: "16px 20px" }}>
                        <div style={{ width: 120, flexShrink: 0 }}>
                          <div style={{ fontSize: 14, color: "#a0b4d8", fontWeight: 500 }}>{c.name}</div>
                          <div style={{ fontSize: 10, color: "#3a4a6a" }}>{c.id}</div>
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ height: 6, background: "#1a2840", borderRadius: 3 }}>
                            <div style={{
                              height: "100%", width: `${pct2}%`,
                              background: probColor(c.churn_probability),
                              borderRadius: 3,
                              boxShadow: `0 0 8px ${probColor(c.churn_probability)}88`,
                              transition: "width 0.8s ease"
                            }} />
                          </div>
                        </div>
                        <div style={{ width: 50, textAlign: "right", fontSize: 18, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: probColor(c.churn_probability) }}>
                          {pct2}%
                        </div>
                        <div style={{
                          width: 70, textAlign: "center", padding: "4px 10px",
                          borderRadius: 3, background: rc2.bg, color: rc2.text,
                          fontSize: 10, letterSpacing: "0.1em"
                        }}>
                          {c.risk_level.toUpperCase()}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Summary stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 20 }}>
                  {[
                    { label: "HIGH RISK", count: bulkResult.filter(c => c.risk_level === "High").length, color: "#ff3b3b" },
                    { label: "MEDIUM RISK", count: bulkResult.filter(c => c.risk_level === "Medium").length, color: "#f59e0b" },
                    { label: "LOW RISK", count: bulkResult.filter(c => c.risk_level === "Low").length, color: "#10b981" },
                  ].map(s => (
                    <div key={s.label} className="card" style={{ textAlign: "center", padding: "20px", borderColor: s.color + "33" }}>
                      <div style={{ fontSize: 36, fontFamily: "'Syne', sans-serif", fontWeight: 800, color: s.color }}>{s.count}</div>
                      <div style={{ fontSize: 10, color: "#3a4a6a", letterSpacing: "0.15em", marginTop: 4 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── INSIGHTS TAB ─── */}
        {tab === "insights" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 700 }}>Feature Importance</div>
                <div style={{ fontSize: 12, color: "#3a4a6a", marginTop: 4 }}>Which signals drive churn predictions most</div>
              </div>
              {!importance && (
                <button className="predict-btn" onClick={fetchImportance}>LOAD INSIGHTS</button>
              )}
            </div>

            {!importance ? (
              <div className="card" style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 12, color: "#2a3550", letterSpacing: "0.1em" }}>CLICK LOAD INSIGHTS TO FETCH DATA</div>
              </div>
            ) : (
              <div className="fade-up">
                <div className="card" style={{ padding: "24px" }}>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={importance} layout="vertical" margin={{ left: 160, right: 20 }}>
                      <XAxis type="number" tick={{ fill: "#3a4a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="feature" tick={{ fill: "#6a8aaa", fontSize: 11 }}
                        tickFormatter={formatFeature} axisLine={false} tickLine={false} width={160} />
                      <Tooltip
                        contentStyle={{ background: "#0d1220", border: "1px solid #1e2840", borderRadius: 4, fontSize: 12 }}
                        formatter={(v) => [`${(v * 100).toFixed(2)}%`, "Importance"]}
                        labelFormatter={formatFeature}
                      />
                      <Bar dataKey="importance" radius={[0, 3, 3, 0]}>
                        {importance.map((entry, i) => (
                          <Cell key={i} fill={`hsl(${220 - i * 18}, 70%, 55%)`} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
                  {importance.slice(0, 4).map((f, i) => (
                    <div key={f.feature} className="card" style={{ display: "flex", gap: 14, alignItems: "center" }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 4, flexShrink: 0,
                        background: `hsl(${220 - i * 18}, 70%, 55%)22`,
                        border: `1px solid hsl(${220 - i * 18}, 70%, 55%)44`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 14,
                        color: `hsl(${220 - i * 18}, 70%, 65%)`
                      }}>#{i + 1}</div>
                      <div>
                        <div style={{ fontSize: 12, color: "#a0b4d8" }}>{formatFeature(f.feature)}</div>
                        <div style={{ fontSize: 11, color: "#3a4a6a" }}>{(f.importance * 100).toFixed(1)}% impact</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
