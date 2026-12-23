# ResGen AI

Full-stack AI interview preparation platform that analyzes a candidate's PDF resume, self-description, and target job description using **Google Gemini** to generate a structured interview report with a match score, technical & behavioral questions, skill gaps, and an interactive day-by-day preparation road map.

---

## Features

- **Authentication & Sessions:** Register, login, logout (with MongoDB JWT token blacklisting), cookie-based session auth, and automatic session restoration on refresh (`GET /api/auth/getme`).
- **Resume Upload & AI Analysis:** Drag-and-drop PDF upload (`multer` + `pdf-parse` v2, PDF-only, max **3 MB**), target job description (`5000` char counter), and optional self-description.
- **Structured AI Reports:** Generates schema-validated JSON via `@google/genai` (`gemini-3.5-flash-lite`) and **Zod v4** (`z.toJSONSchema`), stored per user in MongoDB.
- **Interactive Interview Workspace (`/interview/:interviewId`):**
  - Connected vertical timeline **Preparation Road Map** with MongoDB-persisted task checkboxes and live progress bar.
  - **Technical & Behavioral Questions** accordions with **Expand all / Collapse all** and one-click **Copy Q&A**.
  - Animated **Match Score** SVG ring and severity-tinted **Skill Gaps** (`low` / `medium` / `high`).
  - **Job & Resume** tab to view and copy the submitted job description, self-description, and extracted resume text.
  - **Export `.md`** download and **Delete** with inline confirmation.
- **Report History Dashboard (`/`):** Lists all saved interview reports with match scores, question counts, skill gap counts, and prep progress.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router 8, Axios, SCSS (`sass-embedded`) |
| **Backend** | Node.js, Express 5, MongoDB, Mongoose 9 |
| **Auth & Security** | JWT (`jsonwebtoken`), cookies (`cookie-parser`), `bcrypt`, `cors` |
| **AI & Parsing** | Google Gemini (`@google/genai`), Zod v4 (`zod`), `multer`, `pdf-parse` v2 |

---

## Project Structure

```text
xy-Youtube/
├── Backend/
│   ├── server.js
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── config/
│       │   └── database.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   └── interview.controller.js
│       ├── middleware/
│       │   ├── auth.middleware.js
│       │   └── file.middleware.js
│       ├── models/
│       │   ├── blacklist.model.js
│       │   ├── interviewReport.model.js
│       │   └── user.model.js
│       ├── routes/
│       │   ├── auth.route.js
│       │   └── interview.routes.js
│       └── services/
│           ├── ai.service.js
│           └── temp.js
├── Frontend/
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── app.route.jsx
│       ├── style.scss
│       └── features/
│           ├── auth/
│           │   ├── auth.context.jsx
│           │   ├── auth.form.scss
│           │   ├── components/Protected.jsx
│           │   ├── hooks/useAuth.js
│           │   ├── pages/{Login,Register}.jsx
│           │   └── services/auth.api.js
│           └── interview/
│               ├── interview.context.jsx
│               ├── hooks/useInterview.js
│               ├── pages/{Home,Interview}.jsx
│               ├── services/interview.api.js
│               └── style/{home,interview}.scss
└── README.md
```

---

## Environment Variables

### `Backend/.env`

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database-name>
JWT_SECRET=<your-jwt-secret>
GOOGLE_GENAI_API_KEY=<your-gemini-api-key>
PORT=3000
```

> `PORT` is optional and defaults to `3000`.

### `Frontend/.env` *(optional)*

```env
VITE_BACKEND_URL=http://localhost:3000
```

> Defaults to `http://localhost:3000` if omitted.

---

## Local Setup

1. **Install dependencies**

   ```powershell
   cd Backend
   npm install

   cd ..\Frontend
   npm install
   ```

2. **Configure environment files** using the templates above (`Backend/.env`, and optionally `Frontend/.env`).

3. **Start the Backend** (in terminal 1)

   ```powershell
   cd Backend
   npm run dev
   ```

   Runs on `http://localhost:3000` and logs `Connected to DB`.

4. **Start the Frontend** (in terminal 2)

   ```powershell
   cd Frontend
   npm run dev
   ```

   Runs on `http://localhost:5173`.

---

## Available Scripts

### Backend (`Backend/`)
- `npm run dev` — Start Express server with `nodemon` (`server.js`).

### Frontend (`Frontend/`)
- `npm run dev` — Start Vite development server.
- `npm run build` — Build production bundle into `Frontend/dist/`.
- `npm run preview` — Preview the production build locally.
- `npm run lint` — Run ESLint across the frontend.

---

## API Reference

All protected routes require the `token` cookie set by `/api/auth/register` or `/api/auth/login`.

### Auth Routes (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Create user (`username`, `email`, `password`) and set `token` cookie. |
| `POST` | `/api/auth/login` | Public | Authenticate user (`email`, `password`) and set `token` cookie. |
| `GET` | `/api/auth/logout` | Public | Blacklist current `token` cookie and clear it. |
| `GET` | `/api/auth/getme` | Protected | Return the currently authenticated user's profile. |

### Interview Routes (`/api/interview`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/interview/` | Protected | `multipart/form-data` (`resume` PDF optional if `selfDescription` provided, `jobDescription` required). Parses PDF, generates Gemini report, saves to MongoDB. |
| `GET` | `/api/interview/` | Protected | List all interview reports for the logged-in user (newest first, excludes raw `resume` & `selfDescription`). |
| `GET` | `/api/interview/report/:interviewId` | Protected | Fetch a single interview report by ID owned by the logged-in user. |
| `PATCH` | `/api/interview/report/:interviewId/tasks` | Protected | Update `completedTasks` array (`string[]`) for a report's preparation plan. |
| `DELETE` | `/api/interview/report/:interviewId` | Protected | Delete an interview report owned by the logged-in user. |

---

## Frontend Routes

| Path | Access | Page |
|---|---|---|
| `/login` | Public | Login form |
| `/register` | Public | Register form |
| `/` | Protected | Dashboard — create report & view recent reports |
| `/interview/:interviewId` | Protected | Interactive report viewer & Road Map checklist |

---

## Troubleshooting

- **`querySrv ECONNREFUSED` on MongoDB Atlas:** `Backend/src/config/database.js` calls `dns.setServers(['8.8.8.8', '1.1.1.1'])` to bypass ISP/router DNS SRV refusals. If connections still fail with `ETIMEDOUT`, allowlist your current IP in **MongoDB Atlas → Security → Network Access** and ensure outbound port `27017` isn't blocked.
- **Gemini `503 UNAVAILABLE`:** Indicates temporary high demand on the model (`gemini-3.5-flash-lite`). Wait a few seconds and retry the request.
- **`pdf-parse` v2 `DOMMatrix is not defined` on Windows:** Ensure the Windows native binding `@napi-rs/canvas-win32-x64-msvc` is installed inside `Backend/node_modules` (listed under `optionalDependencies` in `Backend/package.json`).
