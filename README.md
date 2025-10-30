# 🎓 NCS Army School Application Dashboard

[![React](https://img.shields.io/badge/Frontend-React-blue?logo=react)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-green?logo=node.js)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/Database-Supabase%20(PostgreSQL)-48a786?logo=supabase)](https://supabase.com/)
[![Deployed on Vercel](https://img.shields.io/badge/Frontend-Vercel-black?logo=vercel)](https://vercel.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](**[LICENSE_FILE_LINK]**)

> A full-stack **Academic Management Dashboard** developed by **[Yash Bhilare](https://www.linkedin.com/in/yash-bhilare/)** for the Army Law School. It provides **real-time risk assessment**, **attendance analysis**, and **simplified course registration** for Cadets, Faculty, and Administrators.
>
> Built with **React** frontend, **Node.js** backend, and a **Supabase (PostgreSQL)** database.

---

## 🌐 Live Demo

Frontend: **[https://ncs-army-school-app.vercel.app/login](https://ncs-army-school-app.vercel.app/login)**
Backend API: **[Insert Backend API URL here, e.g., https://armyschoolapi.onrender.com]**

---

## ⭐ Main Objectives

The dashboard is designed to solve critical administrative and academic challenges:

* **Reduce Manual Reporting Time:** Automating data aggregation and visualization for key stakeholders.
* **Real-Time Risk Assessment:** Analyzing student late marks and performance data to identify students at risk.
* **Operational Efficiency:** Simplifying administrative tasks like course registration and schedule management.

---

## ✨ Key Features

The system offers powerful features tailored for an educational environment:

* **📊 Operational Dashboard:**
    * Snapshot of **Total Students**, **Active Courses**, and **Average Attendance**.
    * Real-time view of **Present Today** count and **Today's Class Schedule**.
* **🧑‍🎓 Student Details Management:**
    * Comprehensive **Total Student List** with detailed profiles.
    * Easy filtering by **Course** and **Semester**.
* **🗓️ Timetable & Scheduling:** A dedicated view for current and future academic timetables.
* ** attendance Tracking:** Detailed page for viewing and managing attendance, including **late remarks analysis**.
* **📄 Reports & Exports:**
    * Dedicated Reports Page for administrative review.
    * Functionality to download reports in **CSV and Excel** format.

---

## 🏗️ Architecture & Tech Stack

| Layer | Technology | Key Components |
| :--- | :--- | :--- |
| **Frontend** | React | State management, UI rendering, client-side routing. |
| **Backend** | Node.js (Express) | RESTful API, business logic, authentication. |
| **Database** | Supabase (PostgreSQL) | Scalable data storage and real-time capabilities. |
| **Styling/UI** | Tailwind CSS / Bootstrap / Material UI | Consistent and rapid styling for a professional interface. |
| **ORM** | Prisma | Database toolkit for migrations and efficient data access. |

---

## ⚙️ Local Development Setup

### 1️⃣ Prerequisites

* **Node.js** (LTS version)
* **npm** or **yarn**
* **Supabase Project Instance** (or local PostgreSQL setup)
* **Git**

### 2️⃣ Clone Repository

```bash
git clone [https://github.com/yashbnucleosys-21/Army-law-school-dashboard.git](https://github.com/yashbnucleosys-21/Army-law-school-dashboard.git)
cd Army-law-school-dashboard
```

### 3️⃣ Backend Setup

```bash
cd backend
npm install
```

### Create .env file:

# SUPABASE DATABASE CONNECTION STRING
```
DATABASE_URL="postgresql://<user>:<password>@<host>:5432/<dbname>"
```

# BACKEND SECRETS
```
PORT=5000
JWT_SECRET=your_secure_jwt_key
```

### Run migrations and start backend:
```
npx prisma migrate dev  # Set up the database schema
npm run server
# Server running on http://localhost:5000
```

### 4️⃣ Frontend Setup

```
cd ../frontend
npm install
```

### Create .env.local file:

```
# POINT FRONTEND TO THE LOCAL BACKEND API
VITE_API_URL="http://localhost:5000"

# SUPABASE CLIENT KEYS (if used directly in frontend)
VITE_SUPABASE_URL="YOUR_SUPABASE_PROJECT_URL"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_PUBLIC_KEY"
```

### Start frontend:
```
npm run dev
# App running at http://localhost:5173 (or default Vite port)
```

## 📂 Project Structure
The project maintains a clear separation of concerns with dedicated frontend and backend directories.

    Army-law-school-dashboard/
    ├── backend/
    │   ├── src/
    │   │   ├── routes/         # API route definitions
    │   │   ├── controllers/    # Request handlers and business logic
    │   │   ├── models/         # Database models (Prisma schema)
    │   │   └── utils/          # Utility functions
    │   ├── server.js           # Node.js/Express server entry point
    │   └── package.json
    └── frontend/
        ├── src/
        │   ├── pages/          # Dashboard, StudentDetails, Timetable, etc.
        │   ├── components/     # Reusable UI components (charts, tables)
        │   ├── App.jsx
        │   └── App.css
        └── package.json


## 🤝 Contribution Guidelines

We welcome contributions! Please follow these steps:

1.  **Fork** the repository.
2.  Create a feature branch: `git checkout -b feature/new-attendance-view`.
3.  Commit your changes: `git commit -m "feat: implemented detailed attendance view"`.
4.  Push to your branch & create a **Pull Request**.

---

## 📜 License

This project is licensed under the **MIT License**.

---

## 👨‍💻 Author

Developed by **[Yash Bhilare](https://www.linkedin.com/in/yash-bhilare/)** – Nucleosys Tech

📧 **Email:** yashbhilare209@gmail.com

🌐 **Live Demo:** [https://ncs-army-school-app.vercel.app/login](https://ncs-army-school-app.vercel.app/login)

⭐ If you found this project helpful, please give it a **star** on GitHub!
