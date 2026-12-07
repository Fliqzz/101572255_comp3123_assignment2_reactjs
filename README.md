# COMP 3123 Assignment 2: Full Stack Employee Management App (MERN)

A secure full stack application where each user signs up, logs in and manages **only the employees they created**. It includes search by department or position and profile picture uploads.

* **Backend:** the Assignment 1 secure REST API (Node.js, Express, MongoDB/Mongoose), updated with a search API, profile picture upload and CORS.
* **Frontend:** React (Vite), `react-router-dom`, Axios and React-Bootstrap.
* **Deployment:** Docker Compose with four services: `mongo`, `mongo-express`, `backend` and `frontend`.

**Repository:** `101572255_comp3123_assignment2_reactjs`

---

## Table of contents
1. [Architecture](#1-architecture)
2. [Project structure](#2-project-structure)
3. [Installation and running](#3-installation-and-running)
4. [Configuration (environment variables)](#4-configuration-environment-variables)
5. [API reference](#5-api-reference)
6. [Authentication and authorization](#6-authentication-and-authorization)
7. [Security](#7-security)
8. [Frontend](#8-frontend)
9. [Logging and health check](#9-logging-and-health-check)
10. [Testing](#10-testing)
11. [Sample test credentials](#11-sample-test-credentials)
12. [Known limitations](#12-known-limitations)
13. [Screenshots](#13-screenshots)

---

## 1. Architecture

```mermaid
flowchart LR
    B["Browser<br/>React app (localhost:3000)"] -- "HTTPS/HTTP + JSON<br/>Authorization: Bearer JWT" --> API["Express API<br/>(localhost:5000)"]
    B -- "GET /uploads/<file>" --> API
    API -- "Mongoose" --> DB[("MongoDB<br/>comp3123_assignment2")]
    ME["mongo-express<br/>(localhost:8081)"] --> DB
    API --> FS[("uploads volume<br/>profile pictures")]
    API --> LOG[("logs volume<br/>app.log / error.log")]
```

* The **browser** loads the React app from the `frontend` container (nginx) and then calls the API directly at `http://localhost:5000` using Axios.
* The **backend** is the only component that talks to MongoDB. The frontend has no database driver or connection string.
* Inside Docker the backend reaches MongoDB at `mongodb://...@mongo:27017/comp3123_assignment2`. `mongo` is the Compose service name, which Docker's internal DNS resolves.
* Because the React app (`:3000`) and the API (`:5000`) are **different origins**, the browser enforces CORS. The API allows only the origin in `CORS_ORIGIN`.

**Request flow for a protected call:**

```
React page -> employeeApi.js -> shared Axios instance
           -> request interceptor adds "Authorization: Bearer <jwt>"
           -> Express: helmet -> cors -> rate limiter -> authenticate (verify JWT, load user)
           -> [multer upload] -> express-validator -> controller (query filtered by req.user.id)
           -> JSON response -> response interceptor (401 => clear session, go to /login)
```

## 2. Project structure

```
101572255_comp3123_assignment2_reactjs/
├── docker-compose.yml          # 4 services + named volumes
├── .env.example                # variables for Docker Compose (copy to .env)
├── .gitignore
├── README.md
├── docs/
│   ├── sample-app.log          # sample of real log output
│   └── screenshots/            # put submission screenshots here
├── postman/
│   └── COMP3123_Assignment2.postman_collection.json
├── backend/
│   ├── Dockerfile  .dockerignore  .env.example  package.json
│   ├── server.js               # starts DB connection + HTTP server
│   ├── app.js                  # Express app: helmet, cors, limiters, routes, errors
│   ├── config/   env.js (reads/validates env vars), db.js (Mongo connection)
│   ├── models/   User.js, Employee.js
│   ├── controllers/ userController.js, employeeController.js
│   ├── routes/   userRoutes.js, employeeRoutes.js
│   ├── middleware/ auth.js, upload.js, validate.js, rateLimiter.js,
│   │               requestLogger.js, errorHandler.js
│   ├── validators/ userValidators.js, employeeValidators.js
│   ├── utils/    logger.js, AppError.js, asyncHandler.js, escapeRegex.js, fileStorage.js
│   ├── uploads/  (.gitkeep) stored profile pictures (git-ignored)
│   └── logs/     (.gitkeep) app.log, error.log (git-ignored)
└── frontend/
    ├── Dockerfile  nginx.conf  .dockerignore  .env.example  package.json  vite.config.js
    ├── index.html
    ├── public/   favicon.svg, placeholder-avatar.svg
    └── src/
        ├── main.jsx  App.jsx  index.css
        ├── api/        axiosClient.js, authApi.js, employeeApi.js
        ├── context/    AuthContext.jsx, ToastContext.jsx
        ├── components/ AppNavbar, ProtectedRoute, PublicOnlyRoute, EmployeeTable, EmployeeForm,
        │               PictureInput, SearchBar, Avatar, ConfirmDeleteModal, LoadState, AuthCard
        ├── pages/      LoginPage, SignupPage, EmployeeListPage, AddEmployeePage,
        │               EmployeeDetailsPage, EditEmployeePage, NotFoundPage
        ├── hooks/      useDebounce, useEmployee, useDocumentTitle
        └── utils/      session.js, validation.js, errorMessage.js, format.js
```

## 3. Installation and running

### 3.1 Clone

```bash
git clone https://github.com/Fliqzz/101572255_comp3123_assignment2_reactjs.git
cd 101572255_comp3123_assignment2_reactjs
```

### 3.2 Option A: Docker Compose (recommended)

Requires Docker Desktop (or Docker Engine with the Compose plugin).

```bash
cp .env.example .env
# edit .env: set MONGO_ROOT_PASSWORD, ME_BASICAUTH_PASSWORD and a long random JWT_SECRET
# (use letters and digits only in the Mongo password, because it is placed inside a URI)

docker compose up --build
```

| URL | What |
|-----|------|
| http://localhost:3000 | React app |
| http://localhost:5000/health | API health check |
| http://localhost:8081 | mongo-express (log in with `ME_BASICAUTH_*` from `.env`) |

Useful commands:

```bash
docker compose ps                                  # shows "healthy" for mongo and backend
docker compose logs -f backend                     # live backend logs
docker compose exec backend tail -n 50 logs/app.log
docker compose down                                # stop (data is kept in volumes)
docker compose down -v                             # stop and DELETE all data, uploads and logs
```

**How Compose connects the services**

* All services share the default Compose network. The backend uses the host name `mongo`, and mongo-express does too.
* `mongo` has **no published port**, so MongoDB cannot be reached from the host or the browser. You inspect the data through mongo-express, which is bound to `127.0.0.1` only.
* `backend` waits for `mongo` to be healthy. `frontend` waits for `backend` to be healthy (`GET /health`).
* Named volumes: `mongo-data` holds the database, `uploads-data` holds profile pictures, and `backend-logs` holds log files. All three survive `docker compose up --build`.
* `VITE_API_URL` is passed as a **build argument**. It is baked into the static JS bundle. It is `http://localhost:5000` and not `http://backend:5000`, because the code runs in the user's browser, which cannot resolve Docker service names.

### 3.3 Option B: run locally without Docker

Requires Node.js 20+ and a MongoDB server on `localhost:27017`.

```bash
# Backend
cd backend
cp .env.example .env          # set JWT_SECRET; MONGODB_URI already points to localhost
npm install
npm run dev                   # http://localhost:5000

# Frontend (second terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:3000
```

The frontend was created with **Vite** instead of create-react-app. `npm run build` produces `frontend/dist/`.

### 3.4 Run the API tests

Import `postman/COMP3123_Assignment2.postman_collection.json` into Postman and run the folders in order (see [Testing](#10-testing)).

## 4. Configuration (environment variables)

No real secrets are committed. `.env` files are git-ignored and only `.env.example` files are in the repository.

**Backend** (`backend/.env` for local runs; set by `docker-compose.yml` from the root `.env` for Docker)

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | no | `5000` | API port |
| `NODE_ENV` | no | `development` | Environment name |
| `MONGODB_URI` | **yes** | `mongodb://localhost:27017/comp3123_assignment2` | Database connection. The DB name is `comp3123_assignment2` |
| `JWT_SECRET` | **yes** | *(long random string)* | Signs and verifies JWTs |
| `JWT_EXPIRES_IN` | no | `1h` | Token lifetime |
| `CORS_ORIGIN` | **yes** | `http://localhost:3000` | Allowed browser origin(s), comma-separated. No wildcard |
| `AUTH_RATE_LIMIT_WINDOW_MINUTES` / `AUTH_RATE_LIMIT_MAX` | no | `15` / `10` | Login/signup limiter |
| `API_RATE_LIMIT_WINDOW_MINUTES` / `API_RATE_LIMIT_MAX` | no | `15` / `300` | General API limiter |
| `MAX_UPLOAD_BYTES` | no | `2097152` | Max picture size (2 MB) |
| `LOG_LEVEL` | no | `http` | Winston level |

The server refuses to start if `MONGODB_URI`, `JWT_SECRET` or `CORS_ORIGIN` is missing.

**Root `.env`** (Docker Compose only)

| Variable | Purpose |
|---|---|
| `MONGO_ROOT_USERNAME`, `MONGO_ROOT_PASSWORD` | MongoDB root account, also used to build the backend's `MONGODB_URI` |
| `ME_BASICAUTH_USERNAME`, `ME_BASICAUTH_PASSWORD` | Login for mongo-express |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `AUTH_RATE_LIMIT_MAX`, `API_RATE_LIMIT_MAX`, `LOG_LEVEL` | Passed to the backend |
| `VITE_API_URL` | Build argument for the frontend |

**Frontend** (`frontend/.env`)

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Backend origin used by Axios and for picture URLs |

Every `VITE_*` variable is public, because it ends up in the JavaScript sent to the browser. Never put secrets there.

## 5. API reference

Base paths: `/api/v1/user` and `/api/v1/emp`. Every `/api/v1/emp/*` route requires `Authorization: Bearer <jwt>`.

**Response shapes**

```jsonc
// success
{ "success": true, "message": "...", "data": { ... } | [ ... ] }
// error
{ "success": false, "message": "Validation failed. Please check the highlighted fields.",
  "errors": [ { "field": "email", "message": "Email format is invalid" } ] }
```

| # | Method | Endpoint | Success | Description |
|---|---|---|---|---|
| 1 | POST | `/api/v1/user/signup` | 201 | Register `{ username, email, password }` |
| 2 | POST | `/api/v1/user/login` | 200 | `{ username, password }` **or** `{ email, password }` returns `{ token, data.user }` |
| 3 | GET | `/api/v1/emp/employees` | 200 | The authenticated user's employees |
| 4 | POST | `/api/v1/emp/employees` | 201 | Create (JSON or `multipart/form-data` with `profile_picture`) |
| 5 | GET | `/api/v1/emp/employees/{eid}` | 200 | One owned employee |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | 200 | Update (JSON or multipart; partial updates allowed) |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | 204 | Delete an owned employee and its picture file |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | 200 | **NEW**: search own employees |
| – | GET | `/health` | 200 / 503 | Health check (no auth) |
| – | GET | `/uploads/<file>` | 200 | Stored profile pictures (static) |

**Employee object**

```json
{
  "_id": "6730...",
  "first_name": "Nathan", "last_name": "Lamothe", "email": "nathan.lamothe@georgebrown.ca",
  "position": "Developer", "department": "Engineering",
  "salary": 85000, "date_of_joining": "2024-03-15T00:00:00.000Z",
  "profile_picture": "/uploads/9b1c6f0e-3c1d-4a63-8f9e-2a2a7a5d0c11.png",
  "user": "672f...",
  "created_at": "...", "updated_at": "..."
}
```

`profile_picture` is `null` when there is none. The frontend displays `VITE_API_URL + profile_picture`.

**Validation rules**

* User: username 3–30 letters, digits or `_` (unique, stored lowercase); valid, unique email; password 8–64 characters with at least one letter and one digit.
* Employee: all text fields required, trimmed, max 50 characters; names restricted to letters, spaces, `'`, `.`, `-`; valid email (unique **per owner**, so a duplicate returns 409); salary is a positive number; `date_of_joining` is an ISO date (`YYYY-MM-DD`) between 1950 and one year ahead. `eid` must be a valid ObjectId. Sending `user` or `_id` in the body is rejected with 400.

**Search API (`GET /employees/search`)**

* Accepts `department`, `position`, or both. Sending neither returns 400. Each is a string of up to 50 characters, so arrays and objects such as `department[$ne]=x` return 400.
* The query always starts with `{ user: req.user.id }`, so other users' employees can never match.
* Matching is case-insensitive and partial. User text goes through `escapeRegex()` before it is used in `$regex`, so `.*` is searched literally. This prevents regex injection and ReDoS.
* No matches returns `200` with `data: []`.
* The route is registered **before** `/employees/:eid`, so `search` is not parsed as an ID.

**Profile picture upload (POST/PUT)**

* `multipart/form-data`, file field `profile_picture`, plus the normal fields as text parts. JSON bodies still work when there is no picture.
* Allowed: JPEG, PNG, WebP. The MIME type is checked by multer's `fileFilter`, **and** the first bytes of the file (magic numbers) are checked, so a renamed `.php` or `.txt` file returns 400.
* Max size: 2 MB (`MAX_UPLOAD_BYTES`). A larger file returns 400 `Profile picture is too large. Maximum size is 2 MB.`
* The file name is `crypto.randomUUID()` plus an extension derived from the verified MIME type. The client's original name is never used, so path traversal (`../../x`) and executable extensions are impossible.
* Files are stored in `backend/uploads` (a Docker volume) and served read-only by `express.static` (no directory index, no dotfiles, `nosniff`, restrictive CSP). Only the **path** is stored in MongoDB, never raw image bytes.
* Ownership: the employee is loaded and its owner checked **before** the picture is saved on it. If any step fails (validation, 403, 404), the uploaded temp file is deleted.
* On update with a new picture, or with `remove_picture=true`, the old file is deleted **after** the database update succeeds. On delete, the employee's file is removed too.

**Status codes used**

| Code | When |
|---|---|
| 200 | Successful GET/PUT/login |
| 201 | Signup, employee created |
| 204 | Employee deleted (no body) |
| 400 | Validation failure, malformed JSON, invalid ObjectId, bad file type/size |
| 401 | Missing, invalid or expired JWT; wrong login credentials |
| 403 | Employee exists but belongs to another user |
| 404 | Employee or route not found |
| 409 | Duplicate username/email, duplicate employee email for the same owner |
| 429 | Rate limit exceeded |
| 500 | Unexpected error (generic message; details only in `logs/error.log`) |
| 503 | `/health` when the database is not connected |

## 6. Authentication and authorization

**Signup:** the input is validated, duplicates are checked (409), and the password is hashed with bcrypt (12 salt rounds) in a Mongoose `pre('save')` hook. The password field has `select: false` and is stripped by `toJSON`, so it is never returned.

**Login:** the user is found by username **or** email, and the password is compared with `bcrypt.compare`. Unknown users and wrong passwords get the **same** 401 message, so attackers cannot discover which usernames exist. On success the API signs a JWT (`HS256`, payload `{ sub: userId, username }`, expiry `JWT_EXPIRES_IN`).

**Protected endpoints:** `middleware/auth.js` reads `Authorization: Bearer <jwt>` and verifies the signature, algorithm and expiry. It confirms the user still exists and sets `req.user.id`. Missing, invalid and expired tokens each return 401 with a clear message.

**How the frontend stores and sends the token**

* After login the token and basic user info are saved to `localStorage` (`utils/session.js`) and kept in React Context (`AuthContext`). The session therefore survives a page refresh.
* An Axios **request interceptor** adds `Authorization: Bearer <token>` to every request.
* An Axios **response interceptor** watches for 401 on protected calls. It clears the session and redirects to `/login` with a message ("Your session has expired..."). A 401 from `/user/login` is left to the login form ("Incorrect username/email or password").
* On start-up, a token whose `exp` has already passed is discarded. This is only a convenience; the server still verifies every request.
* The token is never written to the console.

**Ownership: a user can only access their own employees**

* The `user` field on Employee is a required `ObjectId` reference to User. It is set **only** from `req.user.id` (the verified JWT). A client-supplied `user` field is rejected.
* List and search queries always include `{ user: req.user.id }`.
* Get, update and delete load the employee with `findOwnedEmployee(eid, req.user.id)`. That returns **404** if the employee doesn't exist and **403** if it belongs to someone else, and the 403 attempt is logged. Changing the `eid` in the URL or query string therefore cannot bypass authorization.
* The frontend only renders what the API returns. Typing `/employees/<another user's id>` shows "This employee belongs to another account" and offers no data.

**Trade-offs of storing the JWT in `localStorage`**

* *Pros:* simple, survives refresh, and works across origins without cookie/CSRF configuration.
* *Cons:* any JavaScript running on the page can read it, so an XSS bug could steal the token. Mitigations here: React escapes output by default, no `dangerouslySetInnerHTML` is used, tokens are short-lived (1 h), nginx sends `X-Frame-Options`/`nosniff`, and the backend sends Helmet's CSP.
* *Stronger alternative:* the backend sets the JWT in a `Secure; HttpOnly; SameSite=Strict` cookie, which JavaScript cannot read. That requires `credentials: true` in CORS, `withCredentials` in Axios, and CSRF protection. It is not implemented here (see Known limitations).

## 7. Security

| Measure | Implementation |
|---|---|
| Password hashing | bcryptjs, 12 rounds; never stored or returned in plain text |
| JWT | HS256, secret from env, expiry, algorithm pinned on verify, user existence re-checked |
| Helmet | Default security headers (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, etc.). Helmet sets `Cross-Origin-Resource-Policy: same-origin`, which would stop the React app on `:3000` from displaying `<img>` files from `:5000`. That header is set to `cross-origin` **only on `/uploads`**; the rest of the API keeps the strict policy. `x-powered-by` is disabled |
| Rate limiting | `express-rate-limit`. **Auth limiter:** 10 requests / 15 min per IP on `POST /user/login` and `POST /user/signup` (slows brute force and credential stuffing). **API limiter:** 300 requests / 15 min per IP on all `/api/*`. When exceeded, the API returns **429** `{ success:false, message, retry_after_seconds }` with a `Retry-After` header. The UI shows "Too many attempts. Please wait N minute(s) and try again." |
| Input validation | express-validator on every body, param and query field; JSON body limit 20 kb; malformed JSON returns 400 |
| CORS | `cors` with an allow-list from `CORS_ORIGIN` (no wildcard); methods `GET, POST, PUT, DELETE, OPTIONS`; headers `Content-Type, Authorization`; exposes `Retry-After` |
| File uploads | Type allow-list plus magic-byte check, 2 MB limit, one file, random names, static serving with `nosniff` and restrictive CSP, cleanup on failure |
| Regex safety | Search input escaped before use in `$regex` |
| Errors | Central handler; stack traces logged but never sent; 500s return a generic message |
| Environment | Secrets only in `.env` (git-ignored); `.env.example` provided; fail-fast if required vars are missing |
| Docker | Backend runs as the non-root `node` user; MongoDB requires a login and isn't published to the host; mongo-express bound to localhost and password-protected |

## 8. Frontend

**Routes** (`src/App.jsx`)

| Route | Screen | Access |
|---|---|---|
| `/login` | Login (username or email + password) | Public. A logged-in user is redirected to `/employees` |
| `/signup` | Signup | Public. A logged-in user is redirected to `/employees` |
| `/employees` | Employee list with search | Protected |
| `/employees/add` | Add employee | Protected |
| `/employees/:id` | Employee details | Protected |
| `/employees/:id/edit` | Update employee | Protected |
| `*` | Not found page | Any |

`ProtectedRoute` redirects to `/login` when there is no session. `PublicOnlyRoute` keeps logged-in users out of login and signup.

**Main components:** `AppNavbar` (links change with login state and show "Signed in as ..."), `EmployeeTable` (thumbnail, name, email, position, department, salary, View/Update/Delete), `SearchBar`, `EmployeeForm` (shared by add and edit), `PictureInput` (file chooser, preview, client checks, "Remove current picture"), `ConfirmDeleteModal`, `Avatar` (falls back to `placeholder-avatar.svg`), `LoadState`, and `ToastContext` for success and failure toasts.

**State and session:** `AuthContext` holds `{ user, isAuthenticated, login, logout }` and is initialized from `localStorage`. `logout()` clears storage and state and navigates to `/login` with `replace: true`. After logout, the Back button lands on a protected route, which immediately redirects to `/login` again. Logging out in one tab also logs out other open tabs, via the `storage` event.

**Axios** (`src/api/axiosClient.js`): one instance with `baseURL = VITE_API_URL + /api/v1` and a 15 s timeout, plus the request and response interceptors described in section 6. All calls live in `src/api/` (`authApi.js`, `employeeApi.js`). Add and update send `FormData` so the picture and the fields travel in one `multipart/form-data` request.

**Search:** the department and position inputs are **debounced (400 ms)** and call `GET /employees/search`. Older in-flight requests are cancelled with `AbortController`, so results never arrive out of order. Results reuse the same table. "Clear" and "Show all employees" return to the full list. No filtering is done in the browser.

**UX:** loading spinner, "No employees yet" empty state, "No matches" search state, error state with "Try again", disabled and "Saving..." buttons while requests run, salaries formatted as CAD currency, dates as "March 15, 2024", responsive table (columns collapse on small screens), labelled inputs with inline errors, a skip link, visible focus styles and `aria-live` regions.

**Error handling** (`utils/errorMessage.js`): every failed request becomes a friendly message, and the app never shows raw error objects.

| Situation | What the user sees |
|---|---|
| 401 on login | "Incorrect username/email or password." |
| 401 elsewhere (expired or invalid token) | Redirect to `/login` with "Your session has expired. Please log in again." |
| 409 | "A user with this username already exists." (field highlighted) |
| 400 | Server field errors shown under each input |
| 403 / 404 / invalid id | "This employee belongs to another account..." or "does not exist..." |
| 429 | "Too many attempts. Please wait N minute(s) and try again." |
| Network down / timeout | "Cannot reach the server. Check your connection or try again in a moment." |
| Bad picture | Client: "Choose a JPEG, PNG or WebP image." / "This image is 6.6 MB. The limit is 2 MB." Server rejections are shown under the picture field |

## 9. Logging and health check

**Where:** `backend/logs/app.log` (all levels) and `backend/logs/error.log` (errors only), in JSON lines with timestamps, rotated at 5 MB × 5 files. Logs are also printed to the console. In Docker they live in the `backend-logs` volume (`docker compose exec backend tail -f logs/app.log`). A real sample is in [`docs/sample-app.log`](docs/sample-app.log).

**What is logged:** server start-up and DB connection (with the password redacted from the URI); one line per request (method, path, status, duration, user id, IP); signups; login successes and failures (with the username attempted); missing, invalid and expired tokens; validation failures (field **names** only); authorization failures (user X tried employee Y); upload rejections; rate-limit hits; blocked CORS origins; creates, updates and deletes; unhandled errors with stack traces (in `error.log`).

**What is intentionally excluded:** request bodies and headers are never logged, so **no passwords, no JWTs or `Authorization` headers, no JWT secret and no database passwords** reach the logs.

**Health check:** `GET http://localhost:5000/health` (no auth, not rate-limited)

```json
{
  "status": "ok",
  "service": "comp3123-assignment2-backend",
  "database": { "state": "connected", "name": "comp3123_assignment2" },
  "uptime_seconds": 42,
  "timestamp": "2026-11-09T01:48:46.579Z"
}
```

It returns **503** with `"status": "degraded"` if MongoDB is not connected. The Docker `HEALTHCHECK` and the Compose `healthcheck` both call it, and the frontend container only starts once the backend reports healthy.

## 10. Testing

**Postman:** `postman/COMP3123_Assignment2.postman_collection.json` contains 52 requests with test scripts, grouped as:

0. Health
1. Signup: valid users A and B, duplicate username and email (409), invalid email, weak password, missing fields, malformed JSON
2. Login: A by username, B by email (each saves a token variable), invalid credentials, missing credentials
3. Employees for User A: create with picture, create as JSON, missing fields, invalid email, salary and date, duplicate (409), wrong file type, file too large, list, get, invalid and non-existent id, update with picture, invalid update
4. Search: department, position, both, no match (`[]`), regex characters, no parameters (400), User B isolation
5. Authentication failures: missing or invalid JWT (401)
6. Two-user ownership: B cannot get, update, replace the picture of, or delete A's employee (403), and the reverse
7. Delete: missing `eid` (400), delete own (204), then get (404)
8. Rate limiting: send login repeatedly until 429

Run with a fresh database and keep the folder order. For the three file-upload requests, choose a file in the **Body** tab (a valid image, a non-image, and an image larger than 2 MB).

**UI test checklist (two-user security scenario)**

1. Sign up and log in as **User A**; add two employees (one with a picture).
2. Log out, sign up and log in as **User B**; add one employee. B's list and search show only B's employee.
3. As B, open `/employees/<A's id>` and `/employees/<A's id>/edit`. Both show "belongs to another account".
4. Log back in as A. A sees only A's employees, and A's search returns only A's employees. Opening B's employee URL is blocked.
5. Log out and visit `/employees`, which redirects to `/login`. The Back button after logout also stays on `/login`.
6. In DevTools, set `localStorage.token` to a garbage value and reload. You are redirected to login with "Invalid authentication token".
7. Enter a wrong password about 11 times; the 429 message appears.
8. Upload a valid picture (preview, then thumbnail), a `.txt` file and an image larger than 2 MB (both rejected with messages).

## 11. Sample test credentials

Non-sensitive accounts used for marking (create them via the signup page or the Postman collection):

| User | Username | Email | Password |
|---|---|---|---|
| A | `usera` | `usera@example.com` | `Password123` |
| B | `userb` | `userb@example.com` | `Password123` |

## 12. Known limitations

* The JWT is stored in `localStorage` (allowed by the assignment). The HttpOnly-cookie approach is described in section 6 but not implemented.
* There is no refresh token. When the 1 h token expires the user must log in again.
* Rate-limit counters are kept in memory, so they reset when the backend restarts and are not shared across multiple backend instances. A store such as Redis would be needed to scale out.
* Pictures are stored on a Docker volume, not in cloud storage. A cloud host with an ephemeral disk would lose them; Cloudinary or S3 would be needed there.
* The `VITE_API_URL` is fixed at build time. Changing it requires rebuilding the frontend image.
* Search matches `department` and `position` only, with no pagination (fine for the expected data size).
* There are no automated unit tests in the repository; testing is done with the Postman collection and the UI checklist.

## 13. Screenshots

All screenshots are located in `docs/screenshots/`.

### 13.1 Login and Signup
![Signup](docs/screenshots/signup.png)
![Account Created](docs/screenshots/accountcreated.png)
![Signup User B](docs/screenshots/signupuserb.png)
![Login](docs/screenshots/login.png)
![Login User A](docs/screenshots/logina.png)
![Invalid Login](docs/screenshots/invalidlogin.png)
![Logout](docs/screenshots/logout.png)

### 13.2 Employee Management
![Employee List](docs/screenshots/employeelist.png)
![Add Employee](docs/screenshots/addemployee.png)
![Employee Added](docs/screenshots/employeeadded.png)
![Employee Details](docs/screenshots/employeedetails.png)
![Employee ID](docs/screenshots/employeeid.png)
![Update Employee](docs/screenshots/updateemployee.png)
![Employee Updated](docs/screenshots/employeeupdated.png)
![Employee Deleted](docs/screenshots/employeedeleted.png)

### 13.3 Profile Pictures and Search
![Employee Picture](docs/screenshots/employeepicture.png)
![Profile Picture](docs/screenshots/pfp.png)
![Search Results](docs/screenshots/searchlist.png)
![Additional Search Results](docs/screenshots/searchlist2.png)
![List Employees](docs/screenshots/listemployee.png)
![Invalid File Size](docs/screenshots/wrongfilesize.png)

### 13.4 API Testing
![Health Check](docs/screenshots/postmanhealth.png)
![Signup User A](docs/screenshots/postmansignupa.png)
![Duplicate Account](docs/screenshots/duplicate.png)

### 13.5 MongoDB Database
![MongoDB Employees](docs/screenshots/mongoemployees.png)
![MongoDB Users](docs/screenshots/mongousers.png)

### 13.6 Docker Deployment
![Docker Deployment](docs/screenshots/dockerdeployment.png)