# EventHive — Event & Booking Management API

EventHive is a backend REST API for managing events and seat-safe ticket bookings built with Node.js, Express, TypeScript, and PostgreSQL. It supports JWT-based authentication, role-based access control (`organizer` vs. `attendee`), parameterized SQL queries via `pg.Pool`, and atomic database transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) with row-level locking (`FOR UPDATE`) to prevent race conditions and overselling.

---

## Links & Submissions

✅ GitHub Repo (Public):      `<https://github.com/tonmoy-free/event_hive_backend>`
✅ Live Deployment (Public):  `<event-hive-backend-ten.vercel.app>`
✅ Interview Video (Public):  `<https://drive.google.com/file/d/1RSuMZM9qT49m9hT8csWv5rIhKvGKCPtC/view?usp=sharing>`
---

## Tech Stack

* **Runtime & Framework:** Node.js, Express, TypeScript
* **Database:** PostgreSQL (`pg` connection pool)
* **Authentication:** JSON Web Tokens (JWT)
* **Architecture:** Layered structure (Routes, Middlewares, Controllers, Services, Database/Pool)

---

## Local Setup Instructions

1. **Clone the repository**
   ```bash
   git clone 
   cd eventhive-backend

2.Install dependencies=>npm install
3.Configure environment variables=> .env.example .env 
4.Set up the PostgreSQL database.Create your database in PostgreSQL and run your schema/migration SQL scripts so the users, events, and bookings tables exist.
5.Run in development mode=>npm run dev