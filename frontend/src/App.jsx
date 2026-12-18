import React, { useEffect, useMemo, useState } from "react";

const API_BASE = "/api";

export default function App() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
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
      setLatency(data.query_latency_ms || 0);
    } catch {
      setError("Could not reach Flask API. Start backend/app.py on port 5000.");
    }
  }

  useEffect(() => {
    loadEquipment();
  }, []);

  // Memoized filtering keeps UI updates snappy across large equipment inventories
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = statusFilter === "All" || item.status === statusFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.site.toLowerCase().includes(q) ||
        item.asset_code.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [items, query, statusFilter]);

  const totalOps = useMemo(
    () => items.reduce((sum, item) => sum + (item.daily_ops_count || 0), 0),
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
      const created = await res.json();
      setItems((prev) => [created, ...prev]);
      setName("");
      setSite("");
    }
  }

  async function handleDispatch(id) {
    const res = await fetch(`${API_BASE}/equipment/${id}/dispatch`, { method: "PATCH" });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
    }
  }

  async function handleDelete(id) {
    const res = await fetch(`${API_BASE}/equipment/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="container">
      <header className="topbar">
        <div>
          <span className="eyebrow">Flask API · PostgreSQL · React</span>
          <h1>EquipNet India</h1>
        </div>
        <div className="stats">
          <div className="stat-box"><small>Assets</small><strong>{items.length}</strong></div>
          <div className="stat-box"><small>Daily CRUD Ops</small><strong>{totalOps}</strong></div>
          <div className="stat-box"><small>Query Latency</small><strong>{latency} ms</strong></div>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <form className="panel form-grid" onSubmit={handleAdd}>
        <input
          placeholder="Equipment name (e.g., Air Compressor)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Machinery">Machinery</option>
          <option value="Heavy Press">Heavy Press</option>
          <option value="Power">Power</option>
          <option value="Logistics">Logistics</option>
        </select>
        <input
          placeholder="Site (e.g., Chennai)"
          value={site}
          onChange={(e) => setSite(e.target.value)}
          required
        />
        <button type="submit" className="btn-primary">+ Add Equipment</button>
      </form>

      <div className="panel toolbar">
        <input
          placeholder="Search by code, name, or site..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="tabs">
          {["All", "Ready", "Dispatched", "Maintenance"].map((st) => (
            <button
              key={st}
              type="button"
              className={statusFilter === st ? "tab active" : "tab"}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Equipment</th>
              <th>Category</th>
              <th>Site</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => (
              <tr key={item.id}>
                <td className="mono">{item.asset_code}</td>
                <td>{item.name}</td>
                <td>{item.category}</td>
                <td>{item.site}</td>
                <td><span className={`badge ${item.status.toLowerCase()}`}>{item.status}</span></td>
                <td className="actions">
                  <button type="button" onClick={() => handleDispatch(item.id)}>
                    {item.status === "Dispatched" ? "Mark Ready" : "Dispatch"}
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(item.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
