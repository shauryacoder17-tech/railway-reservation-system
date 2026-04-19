# Railway Reservation System

> 🎓 **PBL Project — Database Management System**  
> Built with **PostgreSQL + PL/pgSQL + Node.js + Express + HTML/CSS/JS**

A full-featured railway reservation system with a modern web interface. The core database logic is powered entirely by **PostgreSQL stored procedures, functions, triggers, and role-based access control**.

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| 🔍 **Search Trains** | Find available trains between stations on a specific date |
| 📋 **Train Schedule** | View full stop-by-stop schedule of any train |
| 🏢 **Station Board** | Live board showing all trains at a station |
| 🎫 **PNR Lookup** | Get complete ticket details by PNR number |
| 🎟️ **Book Tickets** | Book tickets for multiple passengers at once |
| ✨ **Registration** | Create new user accounts |
| 🔐 **Role Security** | PostgreSQL RBAC + Row Level Security |
| 🤖 **Auto Seat Allocation** | Trigger-based best-seat assignment |

---

## 🛠️ Technologies Used

- **Database**: PostgreSQL + PL/pgSQL (stored procedures, functions, triggers, views)
- **Backend API**: Node.js + Express.js
- **Frontend**: Vanilla HTML5 + CSS3 + JavaScript
- **Database Driver**: `pg` (node-postgres)

---

## 🚀 Installation & Setup

### Prerequisites
- [PostgreSQL](https://www.postgresql.org/download/windows/) (v13+)
- [Node.js](https://nodejs.org) (v16+)

---

### Step 1 — Setup the Database

1. Install PostgreSQL and make sure `psql` is in your PATH
2. Navigate to the `src/` directory:
   ```powershell
   cd RailwayReservationSystem/src
   psql -U postgres
   ```
3. Inside `psql`, run:
   ```sql
   \i makefile.sql
   ```
   This creates the database, all tables, procedures, functions, triggers, roles, and seeds test data.

---

### Step 2 — Configure the Backend

```powershell
cd web/backend
copy .env.example .env
```

Edit `.env` and set your PostgreSQL password:
```env
DB_PASSWORD=your_postgres_password_here
```

---

### Step 3 — Install Dependencies & Start

```powershell
cd web/backend
npm install
npm start
```

Open your browser → **http://localhost:3000** 🎉

---

## 🗄️ Database Architecture

### Tables
| Table | Description |
|-------|-------------|
| `railway_station` | Station name, city, state |
| `train` | Train info, total seats, running days |
| `schedule` | Stop-by-stop schedule with arr/dep times and fares |
| `seat` | Individual seat records per train |
| `ticket` | Booking records (PNR, status, passenger, seat) |
| `passenger` | Passenger details |
| `users` | Registered user accounts |

### Roles
| Role | Description |
|------|-------------|
| `station_master` | Add stations, trains, update delays |
| `users` | Book/cancel tickets, view own data |
| `passenger` | Read-only access without an account |
| `dbAdmin` | Full database access |

### Test Accounts (pre-seeded)

| Email | Password | Role |
|-------|----------|------|
| `abc@abc.com` | `abc@abc.com` | users |
| `def@def.com` | `def@def.com` | users |
| `passenger` | `passenger` | passenger |

---

## 📁 Project Structure

```
RailwayReservationSystem/
├── src/                          # PostgreSQL source code
│   ├── main/
│   │   ├── tables.sql            # Schema definitions
│   │   ├── queries.sql           # Stored procedures & functions
│   │   ├── triggers.sql          # Auto seat allocation triggers
│   │   ├── views.sql             # Database views
│   │   ├── indexes.sql           # Performance indexes
│   │   ├── operators.sql         # Custom operators
│   │   └── types_and_extensions.sql
│   ├── roles/                    # RBAC + Row Level Security
│   ├── tests/                    # Seed data for demos
│   ├── utils/utils.sql           # Helper functions
│   ├── makefile.sql              # Setup script
│   └── clean.sql                 # Cleanup script
│
├── web/                          # Web application layer
│   ├── backend/
│   │   ├── server.js             # Express server
│   │   ├── db.js                 # PostgreSQL connection
│   │   ├── routes/
│   │   │   ├── trains.js         # Train API endpoints
│   │   │   ├── stations.js       # Station API endpoints
│   │   │   ├── tickets.js        # Ticket API endpoints
│   │   │   └── users.js          # User API endpoints
│   │   └── package.json
│   └── frontend/
│       ├── index.html            # Main web page
│       ├── style.css             # Premium dark theme CSS
│       └── app.js                # Frontend logic
│
├── images/                       # ER diagram and screenshots
├── DESIGN.md                     # Database design decisions
├── FUNCTIONALITIES.md            # Detailed feature documentation
└── README.md
```

---

## 🎯 Key Database Concepts Demonstrated

1. **PL/pgSQL Stored Procedures** — `book_tickets()`, `cancel_booking()`, `add_schedule()`
2. **Functions** — `get_trains()`, `get_fare()`, `get_passenger_details()`, etc.
3. **Triggers** — Auto seat allocation on booking and cancellation
4. **Row Level Security (RLS)** — Users can only see their own data
5. **Custom Types** — `SEAT_TYPE`, `BOOKING_STATUS`, `DAY_OF_WEEK`, `DAY_TIME`
6. **Views** — `stations_trains` for complex join results
7. **Indexes** — Performance optimization on frequently queried columns
8. **Custom Operators** — Array intersection and day-difference operators
9. **UUID Primary Keys** — For PNR numbers using `uuid-ossp` extension

---

## 📜 License

[MIT](LICENSE)

---

*Made with ❤️ for DBMS PBL — 2024*
