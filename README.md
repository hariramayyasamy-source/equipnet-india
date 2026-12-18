# EquipNet India

Full-stack equipment management platform built with **React.js**, **Python & Flask**, and **PostgreSQL** to handle 500+ daily CRUD operations with indexed SQL queries and optimized React state management.

## Live Demo
- **Vercel:** https://hari-equipnet-india.vercel.app/
- **GitHub Pages:** https://hariramayyasamy-source.github.io/equipnet-india/

## Highlights
- **Flask REST API + PostgreSQL:** Structured endpoints for equipment inventory CRUD, status tracking, and dispatch logging.
- **Indexed SQL Queries:** Composite and single-column B-Tree indexes on `status`, `category`, and `site` reduce dispatch lookup latency.
- **Optimized React UI:** Memoized filtering and normalized state updates improve UI rendering responsiveness.

## Project Structure
```text
equipnet-india/
├── backend/
│   ├── app.py
│   ├── schema.sql
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        └── styles.css
```

## Setup

### 1. Database (PostgreSQL)
```bash
createdb equipnet_india
psql -d equipnet_india -f backend/schema.sql
```

### 2. Backend (Flask)
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
