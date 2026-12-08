# MediSlot — Clinic Appointment Booking System

**Subject:** ITUE301 – Advanced Web Development Frameworks (CHARUSAT, B.Tech. Semester 5)  
**Examination:** Open-Book Practical Examination — **Set B**

---

## 1. Project Introduction

**MediSlot** is a full-stack multi-speciality clinic appointment booking platform designed to replace manual phone-and-register appointment tracking. It prevents double-booking of doctor time slots, lets patients book and track appointments online, provides doctors with a role-protected visit management panel, speeds up doctor-list reads with in-memory caching, and triggers asynchronous SMS reminder simulation without blocking HTTP responses.

---

## 2. Features

- **JWT Authentication & Role-Based Access Control:** Patient registration (`bcrypt` password hashing, role forced to `patient`), login with 1-hour JWT (`{ id, role }`), and role enforcement (`patient` vs `doctor`) on both frontend routes and backend endpoints.
- **Dynamic Fee Calculation:** Standard fee for `in-person` visits and 20% discount (`Math.round(consultationFee * 0.8)`) for `video` visits. Displayed live during render on the frontend and enforced authoritatively on the backend.
- **Slot Clash Prevention:** Rejects bookings for unavailable doctors (`400`) and prevents double-booking of the same doctor, UTC date, and time slot (`409 Conflict`), while allowing cancelled slots to be booked again.
- **Patient Appointment Dashboard:** Fetches appointments from MongoDB, supports instant combined client-side filtering (Status + Visit Type), and allows owner-only cancellation of `booked` appointments.
- **Lazy-Loaded Doctor Panel:** Loaded via `React.lazy` + `Suspense` as a separate Vite JS chunk. Allows doctors to advance appointments forward (`booked → checked-in → in-consultation → completed`) and toggle doctor availability.
- **In-Memory Caching (`node-cache`):** Caches `GET /api/v1/doctors` for 60 seconds (`X-Cache: HIT` / `MISS`) and invalidates `doctors:all` when availability changes.
- **Event-Driven Background Processing (`EventEmitter`):** Emits `appointment-booked` after saving an appointment so a 2-second simulated SMS reminder runs asynchronously without delaying the `201 Created` response.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router DOM v6, JavaScript (ES6+), CSS, React Context API, React Hooks, Fetch API |
| **Backend** | Node.js, Express.js, Mongoose, MongoDB, `bcrypt`, `jsonwebtoken`, `node-cache`, Node.js `events` (`EventEmitter`), `dotenv`, `cors`, `nodemon` |

---

## 4. Project Folder Structure

```text
medislot/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── AppointmentCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   └── DoctorPanel.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   └── appointmentRoutes.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   └── appointmentController.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   └── validateAppointment.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── utils/
│   │   └── generateAppointmentNo.js
│   ├── seed/
│   │   └── seedDoctors.js
│   ├── .env.example
│   ├── server.js
│   └── package.json
├── .gitignore
├── README.md
└── VIVA_PREPARATION.md
```

---

## 5. MongoDB Setup

1. Ensure MongoDB Community Server is installed and running locally on `mongodb://127.0.0.1:27017` (or use a MongoDB Atlas connection string).
2. On Windows, verify the MongoDB service is running:
   ```powershell
   Get-Service -Name "*mongo*"
   ```
3. Run the seed script from `medislot/backend` to populate the 3 required doctors and demo test accounts:
   ```bash
   npm run seed
   ```
   This inserts:
   - **Dr. Rahul Shah** – Cardiologist – ₹800 – Available (`true`)
   - **Dr. Priya Patel** – Dermatologist – ₹500 – Available (`true`)
   - **Dr. Amit Mehta** – General Physician – ₹300 – Unavailable (`false`)

---

## 6. Environment Variable Setup

Never commit real `.env` files (`.gitignore` excludes `.env`). Copy the provided templates:

### Backend (`medislot/backend/.env`)
Create from `medislot/backend/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_strong_random_secret_key
```

### Frontend (`medislot/frontend/.env`)
Create from `medislot/frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

## 7. Backend Installation & Run Commands

```bash
cd medislot/backend
npm install
npm run seed
```

Start the backend server (either command starts Express):
```bash
node server.js
# or
npm start
```

For development with auto-restart via `nodemon`:
```bash
npm run dev
```

Backend runs at: `http://localhost:5000` (API base: `http://localhost:5000/api/v1`).

---

## 8. Frontend Installation & Run Commands

```bash
cd medislot/frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`.

To create a production build and inspect bundle chunks:
```bash
npm run build
```

---

## 9. REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient (`bcrypt` hash, role forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue 1-hour JWT `{ id, role }` |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (60s `node-cache`, `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle doctor `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Validate slot, prevent clash (`409`), compute fee, emit reminder event |
| `GET` | `/api/v1/appointments/my` | Patient | Fetch logged-in patient's appointments sorted newest first |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (`403` if not owner, `400` otherwise) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance visit status strictly forward (`booked → checked-in → in-consultation → completed`) |
| `GET` | `/api/v1/appointments` | Doctor / Admin | List all clinic appointments for the Doctor Panel |
| `GET` | `/api/v1/health` | Public | Health check endpoint |

---

## 10. Test Account Instructions

Running `npm run seed` inside `backend/` creates two ready-to-use accounts directly in MongoDB:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Patient** | `patient@medislot.com` | `Patient@123` | You can also register any new patient via `POST /api/v1/auth/register` or the UI. |
| **Doctor** | `doctor@medislot.com` | `Doctor@123` | Created directly in MongoDB (`role: 'doctor'`) because `/auth/register` ignores client roles. |

---

## 11. Richardson Maturity Model Level

MediSlot's API reaches **Richardson Maturity Model Level 2**.

**Justification:**
1. Endpoints are structured around distinct plural resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and use proper HTTP methods (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
2. JSON responses do not embed HATEOAS hypermedia action links (`_links`), so the API does not implement Level 3.

---

## 12. Lazy-Loading Bundle-Size Comparison (Task 2 Evidence)

Measured by running `npm run build` (`vite build`) in `medislot/frontend` before and after wrapping `DoctorPanel` in `React.lazy(() => import('./pages/DoctorPanel'))` + `<Suspense>`:

| Build Configuration | Main JS Bundle File | Raw Size | Gzip Size | Separate `DoctorPanel` Chunk |
| --- | --- | --- | --- | --- |
| **Before Lazy Loading** | `dist/assets/index-BmB0fsaZ.js` | `218.68 kB` | `67.60 kB` | None (bundled into main JS) |
| **After Lazy Loading** | `dist/assets/index-B4dG2Eu4.js` | `215.00 kB` | `67.46 kB` | `dist/assets/DoctorPanel-BYihkUmC.js` (`8.54 kB` / gzip `2.89 kB`) |

### How to Verify Lazy Loading in DevTools (Slow 3G)
1. Start backend (`node server.js`) and frontend (`npm run dev`, or `npm run preview` after `npm run build`).
2. Open Chrome DevTools (`F12`) → **Network** tab → filter by **JS** → set throttling dropdown to **Slow 3G** and check **Disable cache**.
3. Log in as `doctor@medislot.com` / `Doctor@123` or navigate first to `/` and verify `DoctorPanel` chunk is **not** downloaded on the initial route.
4. Navigate to `/doctor`: observe `"Loading doctor tools…"` briefly appear while the browser downloads the `DoctorPanel` JS chunk on demand.

---

## 13. Cache Response-Time Measurement (Task 5 Part A & B)

Measured against the running Express + MongoDB server on `GET /api/v1/doctors` (cache TTL = 60s, key = `doctors:all`):
- **MISS 1:** Initial cold request after server startup.
- **HIT 1, HIT 2, HIT 3:** Subsequent requests served directly from `node-cache`.
- **MISS 2 & MISS 3:** Requests immediately after `PATCH /api/v1/doctors/:id` invalidated `doctors:all`.

| Request | Client Measured Time | Server `requestLogger` Time | `X-Cache` Header |
| --- | --- | --- | --- |
| **MISS 1** | `16.37 ms` | `15 ms` | `MISS` |
| **MISS 2** | `5.80 ms` | `4 ms` | `MISS` |
| **MISS 3** | `4.87 ms` | `3 ms` | `MISS` |
| **Average MISS** | **`9.01 ms`** | **`7.33 ms`** | — |
| **HIT 1** | `1.45 ms` | `1 ms` | `HIT` |
| **HIT 2** | `2.21 ms` | `1 ms` | `HIT` |
| **HIT 3** | `2.81 ms` | `0 ms` | `HIT` |
| **Average HIT** | **`2.16 ms`** | **`0.67 ms`** | — |

**Interpretation:** Cache `HIT` responses are roughly 4× faster than `MISS` responses because `HIT` reads the doctor list directly from Node.js RAM (`node-cache`) without paying the network round-trip and query cost of MongoDB.

*(Note: For your examination PDF report, run these exact requests in Postman on `http://localhost:5000/api/v1/doctors` to screenshot the `X-Cache: MISS` and `X-Cache: HIT` response headers.)*

---

## 14. Scaling Analysis (Task 5 Part D)

If 3 MediSlot backend instances run behind a load balancer, each process has isolated memory: `node-cache` holds different data on each server (invalidating `doctors:all` on Instance 1 leaves stale doctor availability on Instances 2 and 3), and an in-process `EventEmitter` only notifies listeners inside the single instance that handled the `POST` request. Worse, two patients hitting Instance 1 and Instance 2 at the same millisecond can both pass the `Appointment.findOne` clash check before either writes, resulting in a double booking. To keep backend instances truly **stateless** so any server can handle any request safely, replace `node-cache` with a shared **Redis** cache, replace `EventEmitter` with a durable message broker (**RabbitMQ / Kafka / BullMQ**), and enforce slot uniqueness atomically in MongoDB using a **partial unique index** (`{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`) or **transactions**.

---

## 15. Examination Report Screenshots Checklist (`[ROLLNO]_SetB_Report.pdf`)

Capture genuine screenshots of the running system in your environment for each item below:

1. **MyAppointmentsPage with status badges and both filters:** Log in as a patient, book 2 appointments (one `in-person`, one `video`), navigate to `/my-appointments`, and screenshot the `AppointmentCard` list showing status pills, `VIDEO` tag, and both filter dropdowns.
2. **Postman `POST /api/v1/appointments` returning `201`:** Send a valid booking request with Bearer token and screenshot the `201 Created` JSON response containing `appointmentNo`.
3. **Postman duplicate booking returning `409`:** Resend the exact same `doctorId`, `date`, and `timeSlot` and screenshot the `409 Conflict` JSON error response.
4. **Build output showing separate `DoctorPanel` chunk:** Run `npm run build` inside `medislot/frontend` and screenshot the terminal output showing `dist/assets/DoctorPanel-*.js`.
5. **DevTools Network tab with Slow 3G:** Open Chrome DevTools → Network → Slow 3G, visit `/doctor` as a doctor, and screenshot the `DoctorPanel` chunk downloading on demand.
6. **Postman `X-Cache: MISS` and `HIT` headers:** Screenshot the Postman Headers tab for `GET /api/v1/doctors` showing `X-Cache: MISS` on the first call and `X-Cache: HIT` on the next call.
7. **Console log showing `POST` response before `[REMINDER] done`:** Screenshot the backend terminal showing `POST /api/v1/appointments 201 ... ms` printed immediately, followed ~2 seconds later by `[REMINDER] done - ...`.
8. **MongoDB Compass showing saved Appointment:** Connect MongoDB Compass to `mongodb://127.0.0.1:27017`, open `medislot` → `appointments`, and screenshot a saved appointment document.
