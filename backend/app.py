import os
import time
from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

DATABASE_URL = os.getenv("DATABASE_URL", "")
VALID_STATUSES = {"Ready", "Dispatched", "Maintenance"}

CATEGORY_IMAGE_MAP = {
    "Machinery": "./images/cnc-lathe.jpg",
    "Heavy Press": "./images/hydraulic-press.jpg",
    "Power": "./images/generator-unit.jpg",
    "Logistics": "./images/forklift-unit.jpg",
}

_memory_equipment = [
    {
        "id": 1, "asset_code": "EQ-101", "name": "CNC Lathe Unit A",
        "category": "Machinery", "site": "Coimbatore", "status": "Ready",
        "daily_ops_count": 142, "utilization": 86, "image": "./images/cnc-lathe.jpg"
    },
    {
        "id": 2, "asset_code": "EQ-102", "name": "Hydraulic Press H4",
        "category": "Heavy Press", "site": "Chennai", "status": "Dispatched",
        "daily_ops_count": 165, "utilization": 92, "image": "./images/hydraulic-press.jpg"
    },
    {
        "id": 3, "asset_code": "EQ-103", "name": "Generator 125kVA",
        "category": "Power", "site": "Bengaluru", "status": "Ready",
        "daily_ops_count": 118, "utilization": 74, "image": "./images/generator-unit.jpg"
    },
    {
        "id": 4, "asset_code": "EQ-104", "name": "Forklift X200",
        "category": "Logistics", "site": "Hosur", "status": "Maintenance",
        "daily_ops_count": 93, "utilization": 48, "image": "./images/forklift-unit.jpg"
    },
]

_memory_logs = [
    {"id": 1, "asset_code": "EQ-102", "action": "Dispatched to Chennai Hub", "time": "11:20 AM"},
    {"id": 2, "asset_code": "EQ-104", "action": "Scheduled preventive inspection", "time": "10:05 AM"},
    {"id": 3, "asset_code": "EQ-101", "action": "SQL index calibration verified", "time": "09:15 AM"},
]


def get_pg_connection():
    if not DATABASE_URL:
        return None
    import psycopg2
    from psycopg2.extras import RealDictCursor
    return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "equipnet-india-api"})


@app.get("/api/equipment")
def list_equipment():
    started = time.perf_counter()
    status_filter = request.args.get("status", "").strip()
    search = request.args.get("q", "").strip().lower()

    conn = get_pg_connection()
    if conn:
        try:
            with conn, conn.cursor() as cur:
                clauses = []
                params = []
                if status_filter and status_filter in VALID_STATUSES:
                    clauses.append("status = %s")
                    params.append(status_filter)
                if search:
                    clauses.append("(LOWER(name) LIKE %s OR LOWER(site) LIKE %s OR LOWER(asset_code) LIKE %s)")
                    like = f"%{search}%"
                    params.extend([like, like, like])
                where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
                cur.execute(
                    f"SELECT id, asset_code, name, category, site, status, daily_ops_count FROM equipment {where_sql} ORDER BY id DESC",
                    params,
                )
                rows = cur.fetchall()
                for r in rows:
                    r["image"] = CATEGORY_IMAGE_MAP.get(r["category"], "/images/cnc-lathe.jpg")
                    r["utilization"] = 80
        finally:
            conn.close()
    else:
        rows = [
            item for item in _memory_equipment
            if (not status_filter or item["status"] == status_filter)
            and (
                not search
                or search in item["name"].lower()
                or search in item["site"].lower()
                or search in item["asset_code"].lower()
            )
        ]

    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    return jsonify({"items": rows, "logs": _memory_logs[:8], "query_latency_ms": latency_ms})


@app.post("/api/equipment")
def create_equipment():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    category = (data.get("category") or "Machinery").strip()
    site = (data.get("site") or "").strip()
    status = (data.get("status") or "Ready").strip()

    if not name or not site:
        return jsonify({"error": "Both 'name' and 'site' are required."}), 400
    if status not in VALID_STATUSES:
        return jsonify({"error": f"Invalid status. Choose from {sorted(VALID_STATUSES)}."}), 400

    image = CATEGORY_IMAGE_MAP.get(category, "/images/cnc-lathe.jpg")
    conn = get_pg_connection()
    if conn:
        try:
            with conn, conn.cursor() as cur:
                cur.execute("SELECT COALESCE(MAX(id), 100) + 1 AS next_num FROM equipment")
                next_num = cur.fetchone()["next_num"] + 100
                asset_code = data.get("asset_code") or f"EQ-{next_num}"
                cur.execute(
                    """
                    INSERT INTO equipment (asset_code, name, category, site, status, daily_ops_count)
                    VALUES (%s, %s, %s, %s, %s, 1)
                    RETURNING id, asset_code, name, category, site, status, daily_ops_count
                    """,
                    (asset_code, name, category, site, status),
                )
                created = cur.fetchone()
                created["image"] = image
                created["utilization"] = 75
                return jsonify(created), 201
        finally:
            conn.close()

    next_id = max((x["id"] for x in _memory_equipment), default=0) + 1
    asset_code = data.get("asset_code") or f"EQ-{100 + next_id}"
    created = {
        "id": next_id,
        "asset_code": asset_code,
        "name": name,
        "category": category,
        "site": site,
        "status": status,
        "daily_ops_count": 1,
        "utilization": 75,
        "image": image,
    }
    _memory_equipment.insert(0, created)
    _memory_logs.insert(0, {"id": int(time.time() * 1000), "asset_code": asset_code, "action": f"Registered {name} at {site}", "time": datetime.now().strftime("%I:%M %p")})
    return jsonify(created), 201


@app.patch("/api/equipment/<int:item_id>/dispatch")
def toggle_dispatch(item_id):
    conn = get_pg_connection()
    if conn:
        try:
            with conn, conn.cursor() as cur:
                cur.execute("SELECT id, status, category FROM equipment WHERE id = %s", (item_id,))
                row = cur.fetchone()
                if not row:
                    return jsonify({"error": "Equipment not found."}), 404
                next_status = "Ready" if row["status"] == "Dispatched" else "Dispatched"
                cur.execute(
                    """
                    UPDATE equipment
                    SET status = %s, daily_ops_count = daily_ops_count + 1, updated_at = CURRENT_TIMESTAMP
                    WHERE id = %s
                    RETURNING id, asset_code, name, category, site, status, daily_ops_count
                    """,
                    (next_status, item_id),
                )
                updated = cur.fetchone()
                updated["image"] = CATEGORY_IMAGE_MAP.get(updated["category"], "/images/cnc-lathe.jpg")
                updated["utilization"] = 85
                cur.execute(
                    "INSERT INTO dispatch_logs (equipment_id, action) VALUES (%s, %s)",
                    (item_id, next_status),
                )
                return jsonify(updated)
        finally:
            conn.close()

    for item in _memory_equipment:
        if item["id"] == item_id:
            item["status"] = "Ready" if item["status"] == "Dispatched" else "Dispatched"
            item["daily_ops_count"] += 1
            _memory_logs.insert(0, {"id": int(time.time() * 1000), "asset_code": item["asset_code"], "action": f"{item['status']} ({item['site']})", "time": datetime.now().strftime("%I:%M %p")})
            return jsonify(item)
    return jsonify({"error": "Equipment not found."}), 404


@app.delete("/api/equipment/<int:item_id>")
def delete_equipment(item_id):
    conn = get_pg_connection()
    if conn:
        try:
            with conn, conn.cursor() as cur:
                cur.execute("DELETE FROM equipment WHERE id = %s RETURNING id", (item_id,))
                deleted = cur.fetchone()
                if not deleted:
                    return jsonify({"error": "Equipment not found."}), 404
                return jsonify({"deleted": item_id})
        finally:
            conn.close()

    before = len(_memory_equipment)
    _memory_equipment[:] = [x for x in _memory_equipment if x["id"] != item_id]
    if len(_memory_equipment) == before:
        return jsonify({"error": "Equipment not found."}), 404
    return jsonify({"deleted": item_id})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=True)
