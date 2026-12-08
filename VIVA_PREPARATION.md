# MediSlot — Viva Preparation Guide (ITUE301 Set B)

---

## A. Project Introduction in Simple Language

**MediSlot** is a web application for a multi-speciality clinic where patients can register, log in, book appointments with doctors (either **In-person** or **Video**), view and filter their bookings, and cancel booked appointments. Doctors have a separate protected **Doctor Panel** where they can move patients forward through visit stages (`booked → checked-in → in-consultation → completed`) and toggle doctor availability.

It solves three real clinic problems described in Set B:
1. **No double booking:** Two patients cannot book the same doctor, date, and time slot.
2. **Self-service tracking:** Patients can see and filter all their appointments anytime.
3. **Fast doctor listing & non-blocking reminders:** Frequently requested doctor lists are cached in RAM (`node-cache`), and SMS reminders run asynchronously in the background using `EventEmitter` so the booking API responds immediately.

---

## B. Architecture Explanation

MediSlot follows a classic **Client–Server 3-Tier MERN-like Architecture (React + Express + MongoDB)**:

1. **Frontend (`frontend/`)**: Single Page Application built with **React + Vite**.
   - **Routing (`react-router-dom`)**: Maps `/`, `/book`, `/my-appointments`, and lazy-loaded `/doctor`.
   - **Global Auth State (`AuthContext.jsx`)**: Shares `{ user, token, role, login, logout }` across all pages without prop drilling.
   - **API Service (`services/api.js`)**: Sends `fetch()` requests to `VITE_API_URL` with `Authorization: Bearer <token>`.
2. **Backend (`backend/`)**: REST API built with **Node.js + Express.js**.
   - **Middleware Pipeline**: `cors` → `express.json` → `requestLogger` → Route matching → `authGuard` → `authorize` → `validateAppointment` → Controller → `404` handler → Global error handler.
   - **Caching & Events**: `node-cache` caches doctor data in memory; `EventEmitter` triggers background SMS reminder logs.
3. **Database (MongoDB + Mongoose)**:
   - Stores three collections: `users`, `doctors`, and `appointments` with schema validation and compound indexes.

---

## C. Explanation of All Five Examination Tasks

- **Task 1 (React Component Architecture, Routing & State):** Created `LoginPage`, `BookAppointmentPage`, `MyAppointmentsPage`, lazy-loaded `DoctorPanel`, `NavBar`, `ProtectedRoute`, and reusable presentational `AppointmentCard`. Implemented `AuthContext` and derived payable fee directly during render (`80%` rounded for video, `100%` for in-person).
- **Task 2 (API Consumption, Lazy Loading & Measured Performance):** Connected React to Express via `fetch()` and `VITE_API_URL`. Added `useEffect` data fetching with loading/error/`401` handling, combined client-side filters (`array.filter()`), optimistic/response-driven cancel updates, and measured `vite build` before and after `React.lazy`.
- **Task 3 (Express REST API, Middleware Pipeline & JWT Auth):** Built 8+ REST endpoints under `/api/v1/`, `bcrypt` password hashing, 1-hour JWT tokens `{ id, role }`, 4 dedicated middleware files (`requestLogger`, `authGuard`, `authorize`, `validateAppointment`), 404 handler, and global error handler without stack traces.
- **Task 4 (MongoDB + Mongoose Schema Design & Business Rules):** Built `User`, `Doctor`, and `Appointment` schemas with `{ timestamps: true }`, compound indexes, UTC midnight date normalization, server-side fee calculation, clash detection (`409`), forward-only status transitions, and Mongoose error mapping (`ValidationError` → `400`, `11000` → `409`, `CastError` → `400`).
- **Task 5 (Caching, Event-Driven Processing & Scaling Analysis):** Added `node-cache` (`TTL=60s`, key `doctors:all`, `X-Cache: HIT/MISS`, cache invalidation on `PATCH`), `AppointmentEvents` + `reminderListener` (2-second async simulated SMS), measured MISS vs HIT response times, and documented horizontal scaling fixes (Redis, message broker, DB constraints, stateless design).

---

## D. Explanation of Every Important File

### Backend
- `backend/server.js`: Entry point. Loads `.env`, registers `reminderListener`, attaches global middleware (`cors`, `express.json`, `requestLogger`), mounts `/api/v1/*` routes, defines 404 + global error handler, connects DB, and starts Express.
- `backend/config/db.js`: Connects Mongoose to `process.env.MONGO_URI` and exits cleanly if connection fails.
- `backend/models/User.js`: Defines user fields (`name`, unique lowercase `email`, `select: false` `password`, 10-digit regex `phone`, `role` enum).
- `backend/models/Doctor.js`: Defines `name`, `specialization`, `consultationFee` (100–5000), and `isAvailable`.
- `backend/models/Appointment.js`: Defines `appointmentNo` (unique), `patientId`, `doctorId`, `date`, `timeSlot` enum, `visitType` enum, `fee`, `status` enum, plus the 2 compound indexes.
- `backend/middleware/requestLogger.js`: Records start time and listens to `res.on('finish')` to log HTTP method, URL, final status code, and elapsed ms.
- `backend/middleware/authGuard.js`: Reads `Authorization: Bearer <token>`, verifies JWT signature/expiry, sets `req.user = { id, role }`, or returns `401`.
- `backend/middleware/authorize.js`: Higher-order middleware `authorize(...roles)` returning `403` if `req.user.role` is not permitted.
- `backend/middleware/validateAppointment.js`: Checks `doctorId` (`mongoose.isValidObjectId`), valid non-past date (normalized to midnight UTC), allowed `timeSlot`, and allowed `visitType` BEFORE querying MongoDB.
- `backend/controllers/authController.js`: Implements `register` (hashes password with `bcrypt`, forces `role: 'patient'`) and `login` (verifies hash, signs 1-hour JWT).
- `backend/controllers/doctorController.js`: Implements `getDoctors` with `node-cache` (`doctors:all`, `X-Cache: HIT/MISS`) and `updateDoctorAvailability` (`cache.del('doctors:all')`).
- `backend/controllers/appointmentController.js`: Implements booking (doctor check, clash check, server fee calculation, `appointmentNo`, event emission), listing (`my` and all for Doctor Panel), owner-only cancellation, and forward-only status transition.
- `backend/events/appointmentEvents.js`: Defines `class AppointmentEvents extends EventEmitter` and exports one shared instance.
- `backend/listeners/reminderListener.js`: Listens for `'appointment-booked'`, waits 2 seconds asynchronously, logs `[REMINDER] start` and `[REMINDER] done`, and catches any errors.
- `backend/utils/generateAppointmentNo.js`: Generates unique IDs like `MS1796717640536297`.
- `backend/seed/seedDoctors.js`: Seeds the 3 doctors and demo `patient@medislot.com` and `doctor@medislot.com` accounts.

### Frontend
- `frontend/src/context/AuthContext.jsx`: React Context holding `user`, `token`, `role`, `login()`, and `logout()`, synced with `localStorage`.
- `frontend/src/services/api.js`: Central `fetch()` wrapper reading `import.meta.env.VITE_API_URL`.
- `frontend/src/components/NavBar.jsx`: Responsive header using `<Link>` (SPA navigation without reload) showing role-appropriate links and Logout.
- `frontend/src/components/ProtectedRoute.jsx`: Redirects unauthenticated users to `/` and unauthorized roles to `/my-appointments`.
- `frontend/src/components/AppointmentCard.jsx`: Pure presentational card formatting `DD/MM/YYYY`, using a colour-map object for status pills, showing `VIDEO` tag only for video, and showing `Cancel` button only for `booked`.
- `frontend/src/pages/LoginPage.jsx`: Combined Login + Patient Registration form connected to `/auth/login` and `/auth/register`.
- `frontend/src/pages/BookAppointmentPage.jsx`: Booking form computing `payableFee` directly during render and displaying the server-returned `appointmentNo` or 409 conflict message.
- `frontend/src/pages/MyAppointmentsPage.jsx`: Fetches `/appointments/my` in `useEffect`, handles `401` auto-logout, applies combined client-side filters, and cancels appointments in local state.
- `frontend/src/pages/DoctorPanel.jsx`: Lazy-loaded doctor dashboard for advancing appointment statuses and toggling doctor availability.
- `frontend/src/App.jsx`: Configures `BrowserRouter`, `Routes`, `ProtectedRoute`, and `React.lazy` + `Suspense`.

---

## E. 55 Viva Questions & Short Accurate Answers

1. **What is MediSlot?**  
   A full-stack clinic appointment booking system built with React, Vite, Express.js, and MongoDB to prevent double-booking and let patients and doctors manage appointments online.
2. **Why did we use Vite instead of Create React App?**  
   Vite offers instant dev server startup via native ES modules and fast Rollup production builds with automatic code-splitting for `React.lazy`.
3. **What is SPA (Single Page Application)?**  
   A web app that loads one HTML file and updates the view dynamically using JavaScript and React Router without full browser page reloads.
4. **Why do we use `<Link>` instead of `<a>` in NavBar?**  
   `<Link>` changes the URL via client-side routing without reloading the browser, preserving React state (`AuthContext`).
5. **What is `AuthContext` and why use React Context API?**  
   `AuthContext` stores global authentication data (`user`, `token`, `role`, `login`, `logout`) so any component can access it without passing props through every level.
6. **How does `ProtectedRoute` work?**  
   It checks `token` from `AuthContext`; if missing, it redirects to `/`. If `allowedRoles` is provided and `role` doesn't match, it redirects to `/my-appointments`.
7. **Why do we derive `payableFee` during render instead of storing it in `useState`?**  
   Because `payableFee` depends completely on `doctorId` and `visitType`. Computing it during render avoids redundant state and prevents state synchronization bugs.
8. **How is the video consultation fee calculated?**  
   `Math.round(doctor.consultationFee * 0.8)` — 80% of the doctor's consultation fee, rounded to the nearest rupee.
9. **Why is `AppointmentCard` kept presentational without API calls?**  
   Keeping it purely UI-focused makes it reusable, easy to test, and separates presentation from API/business logic.
10. **How does `AppointmentCard` pass data back when Cancel is clicked?**  
    It calls the `onCancel(appointmentNo)` prop callback passed by `MyAppointmentsPage`.
11. **Why do we use `getUTCDate()`, `getUTCMonth()`, `getUTCFullYear()` when formatting `DD/MM/YYYY`?**  
    Because appointment dates are stored at midnight UTC in MongoDB; using UTC getters prevents timezone offsets from shifting the date backward by one day.
12. **How do the two filters on `MyAppointmentsPage` work together?**  
    They use a single `appointments.filter(...)` checking both `(statusFilter === 'All' || a.status === statusFilter)` and `(visitTypeFilter === 'All' || a.visitType === visitTypeFilter)` in memory without calling the backend again.
13. **What happens if `GET /api/v1/appointments/my` returns HTTP `401`?**  
    `MyAppointmentsPage` calls `logout()` to clear the expired/invalid token and redirects the user to `/`.
14. **Why do we reset `loading` inside a `finally` block?**  
    So the loading spinner always stops whether the `fetch()` request succeeds or fails.
15. **How does `React.lazy` + `Suspense` work?**  
    `React.lazy(() => import('./pages/DoctorPanel'))` splits `DoctorPanel` into a separate JS chunk downloaded only when `/doctor` is visited. `Suspense` renders the fallback (`"Loading doctor tools…"`) while the chunk downloads.
16. **How do we verify lazy loading in the browser?**  
    Open DevTools → Network → Slow 3G, visit `/`, confirm no `DoctorPanel` chunk loads; then visit `/doctor` and observe `DoctorPanel-*.js` downloading on demand.
17. **What is CORS and why did we enable it?**  
    Cross-Origin Resource Sharing. Frontend runs on port `5173` and backend on port `5000`; `cors()` lets the browser allow requests between these two origins and exposes the `X-Cache` header.
18. **What is middleware in Express?**  
    Functions that execute between receiving a request and sending a response (`(req, res, next)`), used for logging, authentication, authorization, validation, and error handling.
19. **Why does `requestLogger` use `res.on('finish')`?**  
    Because `res.statusCode` is only finalized after the route handler finishes sending the response, and `finish` lets us measure total response time accurately.
20. **How does `authGuard` verify a user?**  
    It reads the `Authorization: Bearer <token>` header, verifies the signature and expiry using `jwt.verify()`, and attaches `req.user = { id, role }`.
21. **What is the difference between `authGuard` (401) and `authorize` (403)?**  
    `authGuard` checks *who you are* (Authentication → `401` if unauthenticated). `authorize` checks *what you are allowed to do* (Authorization → `403` if wrong role).
22. **Why does `validateAppointment` run before the controller?**  
    Using `mongoose.isValidObjectId()` and date/slot checks in middleware rejects invalid input with `400` immediately before touching MongoDB, saving database resources.
23. **Why must `POST /api/v1/auth/register` ignore any `role` sent by the client?**  
    To prevent privilege escalation where a malicious user sends `{ role: "doctor" }` or `{ role: "admin" }` during signup.
24. **How are doctor accounts created if registration forces `patient`?**  
    Doctor accounts are created directly in MongoDB (e.g., via `seedDoctors.js` or MongoDB Compass) with `role: 'doctor'`.
25. **Why do we use `bcrypt` instead of storing plain passwords or SHA-256?**  
    `bcrypt` automatically salts passwords and uses a configurable work factor (cost `10`), making rainbow table and brute-force attacks vastly harder.
26. **Why does `password` have `select: false` in `User.js`?**  
    So Mongoose automatically excludes the password hash from normal queries; only `login` explicitly asks for `.select('+password')`.
27. **What payload is inside our JWT and what is its expiry?**  
    `{ id: user._id, role: user.role }`, expiring in `1h` (`expiresIn: '1h'`).
28. **Why is `JWT_SECRET` stored in `.env` instead of code?**  
    Hardcoding secrets in source code exposes them if pushed to a public GitHub repository. `.env` keeps secrets out of version control.
29. **Why do we commit `.env.example`?**  
    To document the required environment variable names without revealing actual secret values.
30. **Why must the backend recalculate the consultation fee instead of trusting the frontend?**  
    A user can modify frontend JavaScript or send a fake `fee: 1` via Postman. The backend must always compute the authoritative fee from the database doctor record.
31. **How are appointment dates stored in MongoDB and why?**  
    At midnight UTC (`00:00:00.000Z`), so two bookings for the same calendar day have identical `Date` values and match in `findOne` clash queries.
32. **How is duplicate appointment booking prevented?**  
    Before saving, `appointmentController` runs `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })` and returns `409 Conflict` if found.
33. **Why does the clash query check `status: { $ne: 'cancelled' }`?**  
    Because a cancelled appointment frees up that slot so another patient can book it.
34. **What are the two compound indexes on `Appointment` and why do they exist?**  
    `{ doctorId: 1, date: 1, timeSlot: 1 }` speeds up slot-clash checks; `{ patientId: 1, date: -1 }` speeds up loading a patient's appointments sorted newest first.
35. **What happens if a patient tries to cancel another patient's appointment?**  
    `cancelAppointment` checks `appointment.patientId.toString() !== req.user.id` and returns `403 Forbidden`.
36. **What happens if a patient tries to cancel a `completed` or already `cancelled` appointment?**  
    It returns `400 Bad Request` because only `booked` appointments can be cancelled.
37. **How are doctor status transitions enforced?**  
    Using a `NEXT_STATUS_MAP` (`booked → checked-in → in-consultation → completed`). Any backward or skipped transition returns `400`.
38. **What does `.populate('doctorId', 'name specialization')` do?**  
    It replaces the `doctorId` ObjectId in each appointment with the referenced Doctor's `name` and `specialization` fields.
39. **How are Mongoose errors mapped in the global error handler?**  
    `ValidationError` → `400`, Mongo duplicate key `11000` → `409`, and `CastError` (invalid ObjectId) → `400`, without leaking stack traces.
40. **Why must the 404 handler and global error handler be registered last in `server.js`?**  
    Express runs middleware in order; placing 404 after all routes catches unmatched paths, and placing the 4-argument `(err, req, res, next)` handler last catches errors forwarded via `next(err)`.
41. **What level of the Richardson Maturity Model does MediSlot reach?**  
    Level 2, because it uses resource-oriented URIs (`/doctors`, `/appointments`), standard HTTP verbs (`GET`, `POST`, `PATCH`), and proper status codes, without HATEOAS links (Level 3).
42. **What is `node-cache` and what TTL did we configure?**  
    An in-memory key-value cache inside the Node.js process. We cached `GET /api/v1/doctors` under key `doctors:all` with a 60-second TTL.
43. **What is the difference between `X-Cache: MISS` and `X-Cache: HIT`?**  
    `MISS` means data was not in cache, so Express queried MongoDB and stored it in cache; `HIT` means data was served directly from RAM, which is much faster.
44. **When is `doctors:all` invalidated and why?**  
    Inside `PATCH /api/v1/doctors/:id` via `doctorCache.del('doctors:all')`, so the next `GET /api/v1/doctors` fetches the updated `isAvailable` status from MongoDB instead of serving stale data.
45. **How does `EventEmitter` make SMS reminders non-blocking?**  
    `appointmentController` calls `appointmentEvents.emit('appointment-booked', ...)` without awaiting the 2-second delay in `reminderListener.js`, so HTTP `201` returns immediately.
46. **Why do we extend `EventEmitter` in `events/appointmentEvents.js` and export a single instance?**  
    Exporting one shared singleton instance ensures the emitter (`appointmentController`) and listener (`reminderListener`) communicate on the exact same event bus.
47. **Why must errors inside `reminderListener.js` be caught with `try/catch`?**  
    Because unhandled promise rejections or exceptions inside background event listeners can crash the Node.js process.
48. **Why is `reminderListener` required once in `server.js`?**  
    Requiring it once at startup registers the `.on('appointment-booked')` listener a single time, avoiding duplicate listeners on every request.
49. **What goes wrong with `node-cache` when running 3 backend instances behind a load balancer?**  
    Each instance has separate RAM, so invalidating `doctors:all` on one instance leaves stale cached doctor data on the other two instances.
50. **What goes wrong with in-process `EventEmitter` across 3 instances?**  
    Events emitted in Instance 1 only run on Instance 1, and if that instance restarts mid-delay, the background job is lost.
51. **What goes wrong with the `findOne` slot-clash check across 3 instances?**  
    Two requests arriving simultaneously on different instances can both read "no booking found" before either writes, causing a race-condition double booking.
52. **How do we fix those 3 scaling problems?**  
    Use shared **Redis** for caching, a message broker (**RabbitMQ / BullMQ / Kafka**) for background jobs, and a **MongoDB partial unique index or transaction** for atomic clash prevention.
53. **What is stateless service design?**  
    Keeping no session, cache, or queue state in a server's local RAM so any backend instance behind a load balancer can serve any request identically.
54. **Why is JWT well-suited for stateless backends?**  
    Because user identity and role are signed inside the token itself, so any server instance with `JWT_SECRET` can verify requests without checking server memory.
55. **What is the difference between `PATCH` and `PUT`?**  
    `PUT` replaces an entire resource, whereas `PATCH` applies a partial update (like toggling `isAvailable`, cancelling an appointment, or changing `status`).

---

## F. Important Code Snippets with Line-by-Line Explanations

### 1. Live Fee Calculation During Render (`BookAppointmentPage.jsx`)
```javascript
const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
const payableFee = selectedDoctor
  ? visitType === 'video'
    ? Math.round(selectedDoctor.consultationFee * 0.8)
    : selectedDoctor.consultationFee
  : 0;
```
- **Line 1:** Finds the currently selected doctor object from the `doctors` state array using `doctorId`.
- **Line 2:** Starts a conditional expression; if a doctor is selected, calculate fee, otherwise `0`.
- **Line 3–4:** If `visitType === 'video'`, multiplies `consultationFee` by `0.8` (80%) and rounds to the nearest rupee.
- **Line 5:** Otherwise (`in-person`), uses the full `consultationFee`. Notice no `useState` is used—React recomputes this automatically on every render.

### 2. Slot Clash Prevention & Async Event (`appointmentController.js`)
```javascript
const existingAppointment = await Appointment.findOne({
  doctorId,
  date: appointmentDate,
  timeSlot,
  status: { $ne: 'cancelled' }
});

if (existingAppointment) {
  return res.status(409).json({
    success: false,
    message: 'This time slot is already booked for the selected doctor on this date.'
  });
}
```
- **Lines 1–6:** Queries MongoDB for any appointment with the same doctor, UTC midnight date, and time slot whose status is *not equal* (`$ne`) to `'cancelled'`.
- **Lines 8–13:** If one exists, immediately stops and returns HTTP `409 Conflict`.

### 3. In-Memory Cache with `node-cache` (`doctorController.js`)
```javascript
const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
if (cachedDoctors) {
  res.set('X-Cache', 'HIT');
  return res.status(200).json({ success: true, data: cachedDoctors });
}
const doctors = await Doctor.find().sort({ name: 1 }).lean();
doctorCache.set(DOCTORS_CACHE_KEY, doctors);
res.set('X-Cache', 'MISS');
```
- **Line 1:** Looks up `'doctors:all'` in RAM.
- **Lines 2–5:** On a cache hit, sets `X-Cache: HIT` and returns immediately without touching MongoDB.
- **Lines 6–8:** On a cache miss, fetches from MongoDB, stores in `node-cache` for 60 seconds, and sets `X-Cache: MISS`.

---

## G. Simple Faculty Demonstration Sequence

1. **Show MongoDB & Seeded Data:** Open MongoDB Compass (`medislot` DB) showing `doctors` and `users` collections.
2. **Start Backend & Frontend:** Run `node server.js` in `backend/` and `npm run dev` in `frontend/`.
3. **Patient Registration & Login:** Open `http://localhost:5173`, register a new patient (or log in as `patient@medislot.com`), and show JWT stored via `AuthContext`.
4. **Live Fee & Booking:** Select Dr. Priya Patel (₹500), toggle `Video` → show live `Payable fee: ₹400`, book a slot → show returned `MS...` appointment number AND show `[REMINDER] start` → `POST 201` → `[REMINDER] done` (2s later) in backend console.
5. **Duplicate Slot 409:** Submit the exact same doctor, date, and slot → show `409 Conflict` error message.
6. **My Appointments & Filters:** Show `AppointmentCard` (`DD/MM/YYYY`, status pill, `VIDEO` tag), test both dropdown filters together, and click `Cancel`.
7. **Lazy-Loaded Doctor Panel:** Open DevTools Network (Slow 3G), log in as `doctor@medislot.com`, navigate to `/doctor`, show separate `DoctorPanel` chunk loading, advance an appointment status, and toggle doctor availability.
8. **Cache MISS vs HIT in Postman:** Call `GET /api/v1/doctors` twice in Postman to show `X-Cache: MISS` then `X-Cache: HIT`, then `PATCH` availability and show `X-Cache: MISS` again.

---

## H. Common Errors & How to Solve Them

| Error | Cause | Fix |
| --- | --- | --- |
| `MongoServerSelectionError` / `ECONNREFUSED 127.0.0.1:27017` | MongoDB service is stopped or wrong `MONGO_URI`. | Start MongoDB service (`net start MongoDB` as Admin) and verify `.env` `MONGO_URI`. |
| `401 Invalid or expired token` | JWT expired (after 1 hour) or `JWT_SECRET` changed. | Log out and log in again to get a fresh token. |
| `403 Access denied` | Trying to open `/doctor` or `PATCH /doctors/:id` with a `patient` token. | Log in with the seeded `doctor@medislot.com` account. |
| `409 This time slot is already booked` | Active (`non-cancelled`) booking already exists for that doctor/date/slot. | Pick a different slot/date, or cancel the existing booking first. |
| `400 Appointment date cannot be in the past` | Selected a past date or timezone mismatch. | Pick today's date or a future date (`YYYY-MM-DD`). |
| Frontend `Unable to load your appointments` | Backend server is not running or `VITE_API_URL` is wrong. | Ensure `node server.js` is running on port `5000` and `frontend/.env` has `VITE_API_URL=http://localhost:5000/api/v1`. |

---

## I. 2-Minute Viva Project Explanation Script

> "Good morning/afternoon Sir/Ma'am. My Set B project is **MediSlot**, a clinic appointment booking system built with React, Vite, Express.js, and MongoDB.
>
> On the **frontend**, I used React Router with `AuthContext` and `ProtectedRoute` to separate public login, patient booking/tracking pages, and a lazy-loaded `DoctorPanel`. On the booking page, the consultation fee updates live during render—charging 100% for in-person and 80% rounded for video visits—without extra state. On My Appointments, I fetch patient bookings inside `useEffect`, combine Status and Visit Type filters in memory with `array.filter()`, and render a reusable presentational `AppointmentCard` component. Using `React.lazy` and `Suspense`, `DoctorPanel` builds into its own separate JS chunk and downloads only when a doctor opens `/doctor`.
>
> On the **backend**, every request passes through a global `requestLogger` using `res.on('finish')`, and protected routes pass through `authGuard` (JWT verification) and `authorize` (role checks). Appointment creation runs `validateAppointment` before querying MongoDB, verifies doctor availability, prevents double-booking with a `409 Conflict` check ignoring cancelled slots, recalculates the fee on the server, and generates a unique `MS` appointment number.
>
> For **performance and background work**, `GET /api/v1/doctors` uses `node-cache` with a 60-second TTL (`X-Cache: MISS` then `HIT`), invalidated automatically when a doctor toggles availability. After saving an appointment, the controller emits `appointment-booked` via a custom `EventEmitter` so a 2-second simulated SMS reminder runs asynchronously without delaying the `201` response. Finally, for multi-instance scaling behind a load balancer, we would replace in-memory `node-cache` with Redis, `EventEmitter` with a message broker, and enforce slot uniqueness atomically in the database. Thank you!"
