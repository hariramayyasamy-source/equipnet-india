import React, { useEffect, useMemo, useState } from "react";

const API_BASE = "/api";

export default function App() {
  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [siteFilter, setSiteFilter] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [latency, setLatency] = useState(0);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Machinery");
  const [site, setSite] = useState("");
  const [error, setError] = useState("");

  async function loadEquipment() {
    try {
      setError("");
      const res = await fetch(`${API_BASE}/equipment`);
      const data = await res.json();
      setItems(data.items || []);
      setLogs(data.logs || []);
      setLatency(data.query_latency_ms || 0);
    } catch {
      setError("Could not reach Flask API. Start backend/app.py on port 5000.");
    }
  }

  useEffect(() => {
    loadEquipment();
  }, []);

  const sites = useMemo(
    () => ["All", ...Array.from(new Set(items.map((i) => i.site)))],
    [items]
  );

  // Memoized filtering keeps UI updates responsive across high-volume equipment catalogs
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = statusFilter === "All" || item.status === statusFilter;
      const matchesSite = siteFilter === "All" || item.site === siteFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.site.toLowerCase().includes(q) ||
        item.asset_code.toLowerCase().includes(q);
      return matchesStatus && matchesSite && matchesQuery;
    });
  }, [items, query, statusFilter, siteFilter]);

  const totalOps = useMemo(
    () => items.reduce((sum, item) => sum + (item.daily_ops_count || 0), 0),
    [items]
  );

  const dispatchedCount = useMemo(
    () => items.filter((i) => i.status === "Dispatched").length,
    [items]
  );

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim() || !site.trim()) return;
    const res = await fetch(`${API_BASE}/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, category, site, status: "Ready" })
    });
    if (res.ok) {
      setName("");
      setSite("");
      await loadEquipment();
    }
  }

  async function handleDispatch(id) {
    const res = await fetch(`${API_BASE}/equipment/${id}/dispatch`, { method: "PATCH" });
    if (res.ok) {
      await loadEquipment();
    }
  }

  async function handleDelete(id) {
    const res = await fetch(`${API_BASE}/equipment/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadEquipment();
    }
  }

  return (
    <div className="eq-shell">
      {/* Industrial Left Sidebar */}
      <aside className="eq-sidebar">
        <div className="eq-brand">
          <div className="eq-mark">EQ</div>
          <div>
            <strong>EquipNet India</strong>
            <span>Fleet &amp; Dispatch Ops</span>
          </div>
        </div>

        <div className="eq-side-group">
          <small>Regional Hubs</small>
          {sites.map((hub) => (
            <button
              key={hub}
              type="button"
              className={siteFilter === hub ? "eq-hub active" : "eq-hub"}
              onClick={() => setSiteFilter(hub)}
            >
              <span>{hub === "All" ? "All India Hubs" : hub}</span>
              <b>{hub === "All" ? items.length : items.filter((i) => i.site === hub).length}</b>
            </button>
          ))}
        </div>

        <div className="eq-side-group">
          <small>Live Dispatch Feed</small>
          <div className="eq-logs">
            {logs.map((log) => (
              <div className="eq-log-item" key={log.id}>
                <div className="eq-log-top">
                  <strong>{log.asset_code}</strong>
                  <span>{log.time}</span>
                </div>
                <p>{log.action}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Operations Canvas */}
      <main className="eq-main">
        <header className="eq-topbar">
          <div>
            <span className="eq-eyebrow">Flask REST API · PostgreSQL Indexed · React 18</span>
            <h1>Equipment Operations Console</h1>
          </div>
          <div className="eq-view-switch">
            <button type="button" className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")}>
              Visual Grid
            </button>
            <button type="button" className={viewMode === "table" ? "active" : ""} onClick={() => setViewMode("table")}>
              Compact Table
            </button>
          </div>
        </header>

        <section className="eq-kpi-row">
          <div className="eq-kpi"><small>Active Fleet</small><strong>{items.length} Units</strong></div>
          <div className="eq-kpi"><small>Daily CRUD Ops</small><strong>{totalOps} / day</strong></div>
          <div className="eq-kpi"><small>In Transit / Dispatched</small><strong>{dispatchedCount} Units</strong></div>
          <div className="eq-kpi"><small>Indexed SQL Latency</small><strong>{latency} ms</strong></div>
        </section>

        {error && <div className="eq-alert">{error}</div>}

        <form className="eq-panel eq-form" onSubmit={handleAdd}>
          <input
            placeholder="Register new unit (e.g., Air Compressor 50HP)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="Machinery">Machinery (CNC)</option>
            <option value="Heavy Press">Heavy Press</option>
            <option value="Power">Power Generator</option>
            <option value="Logistics">Logistics (Forklift)</option>
          </select>
          <input
            placeholder="Hub city (e.g., Pune)"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            required
          />
          <button type="submit" className="eq-btn-amber">+ Register Asset</button>
        </form>

        <div className="eq-panel eq-toolbar">
          <input
            placeholder="Search by asset code, equipment name, or city..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="eq-status-tabs">
            {["All", "Ready", "Dispatched", "Maintenance"].map((st) => (
              <button
                key={st}
                type="button"
                className={statusFilter === st ? "active" : ""}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {viewMode === "grid" ? (
          <section className="eq-cards-grid">
            {filteredItems.map((item) => (
              <article className="eq-asset-card" key={item.id}>
                <div className="eq-asset-media">
                  <img src={item.image || "/images/cnc-lathe.jpg"} alt={item.name} />
                  <span className="eq-code">{item.asset_code}</span>
                  <span className={`eq-status ${item.status.toLowerCase()}`}>{item.status}</span>
                </div>
                <div className="eq-asset-body">
                  <h3>{item.name}</h3>
                  <div className="eq-meta">{item.category} · {item.site} Hub</div>
                  <div className="eq-util-row">
                    <span>Utilization</span>
                    <strong>{item.utilization || 80}%</strong>
                  </div>
                  <div className="eq-util-bar">
                    <div className="eq-util-fill" style={{ width: `${item.utilization || 80}%` }} />
                  </div>
                  <div className="eq-card-actions">
                    <button type="button" className="eq-btn-amber" onClick={() => handleDispatch(item.id)}>
                      {item.status === "Dispatched" ? "Return to Ready" : "Dispatch Unit"}
                    </button>
                    <button type="button" className="eq-btn-danger" onClick={() => handleDelete(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <div className="eq-panel eq-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Category</th>
                  <th>Hub</th>
                  <th>Ops / Day</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="eq-table-asset">
                        <img src={item.image || "/images/cnc-lathe.jpg"} alt={item.name} />
                        <div>
                          <strong>{item.name}</strong>
                          <small>{item.asset_code}</small>
                        </div>
                      </div>
                    </td>
                    <td>{item.category}</td>
                    <td>{item.site}</td>
                    <td>{item.daily_ops_count}</td>
                    <td><span className={`eq-status inline ${item.status.toLowerCase()}`}>{item.status}</span></td>
                    <td className="eq-table-actions">
                      <button type="button" className="eq-btn-amber" onClick={() => handleDispatch(item.id)}>
                        {item.status === "Dispatched" ? "Mark Ready" : "Dispatch"}
                      </button>
                      <button type="button" className="eq-btn-danger" onClick={() => handleDelete(item.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
