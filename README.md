# ApplyFlow

ApplyFlow is a full-stack job application tracking website that helps users organize opportunities while they search for a job. It provides a secure account area, application status tracking, search and filtering, pagination, and basic job-search statistics.

## Live Demo

- **Frontend:** [ApplyFlow](https://apply-flow-tawny-iota.vercel.app/)
- **Backend Health Check:** [API Health](https://applyflow-backend-d46t.onrender.com/api/health)
- **GitHub Repository:** [SakalaRahul/ApplyFlow](https://github.com/SakalaRahul/ApplyFlow)

The frontend is deployed on Vercel, the backend is hosted on Render, and MongoDB Atlas is used for database storage.

## Features

- User registration and login
- Full name and E.164-format phone number registration
- JWT-based authenticated sessions
- Protected dashboard
- Total, Applied, Interview, Selected, and Rejected application statistics
- Recent applications
- Create, view, edit, and delete job applications
- Search by company or position
- Filter by application status
- Sort by applied date
- Paginated application lists
- Responsive desktop and mobile layouts
- Loading, empty, validation, success, and error states

## Technology Stack

- **Frontend:** React 19, Vite
- **Backend:** Node.js, Express 5
- **Database:** MongoDB, Mongoose
- **Hosted Database:** MongoDB Atlas
- **Authentication:** JSON Web Tokens (JWT)
- **Validation:** express-validator
- **Backend Testing:** Node.js test runner
- **Frontend Checks:** Oxlint and Vite production build
- **Frontend Hosting:** Vercel
- **Backend Hosting:** Render

## Architecture

The project is split into separate frontend and backend applications.

```text
ApplyFlow/
├── backend/
│   ├── config/          # Database and JWT configuration
│   ├── controllers/     # Auth and application request handling
│   ├── middleware/      # JWT authentication
│   ├── models/          # Mongoose User and JobApplication models
│   ├── routes/          # Express API routes
│   ├── test/            # Isolated integration tests
│   └── server.js        # Express app and server startup
├── frontend/
│   ├── src/
│   │   ├── components/  # Authentication, shell, dashboard, and CRUD UI
│   │   ├── AuthContext.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   ├── index.html
│   └── vite.config.js
└── README.md
```

The frontend calls the backend through the shared `apiRequest` helper and sends the JWT as a Bearer token for protected requests. The backend validates request data, identifies the authenticated user, and returns only applications owned by that user.

## API Endpoints

### Health

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health check |

### Authentication

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register a user |
| POST | `/api/auth/login` | No | Log in and receive a JWT |
| GET | `/api/auth/me` | Bearer token | Get the current user |

Registration requires `fullName`, `email`, `phone`, and `password`. The confirm-password and terms fields are frontend validation concerns and are not stored or sent to the registration API.

### Applications

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/applications` | Bearer token | List applications |
| POST | `/api/applications` | Bearer token | Create an application |
| GET | `/api/applications/:id` | Bearer token | Get one application |
| PUT | `/api/applications/:id` | Bearer token | Update an application |
| DELETE | `/api/applications/:id` | Bearer token | Delete an application |

The list endpoint accepts `search`, `status`, `sort`, `page`, and `limit` query parameters. `search` matches company or position, `status` accepts Applied, Interview, Selected, or Rejected, and `sort` accepts `asc` or `desc` based on applied date.

## Database Models

### User

- `fullName` — optional trimmed string
- `phone` — optional trimmed string
- `email` — required, normalized, trimmed, and unique
- `password` — required; hashed with bcrypt before storage and excluded from normal JSON responses
- `createdAt` and `updatedAt` — timestamps

Legacy users without `fullName` or `phone` can still log in.

### JobApplication

- `company` — required string
- `position` — required string
- `location` — optional string
- `status` — Applied, Interview, Selected, or Rejected
- `jobType` — Full-time, Internship, or Contract
- `salary` — optional nonnegative number
- `jobUrl` — optional URL
- `appliedDate` — date
- `notes` — optional string
- `user` — required reference to the owning user
- `createdAt` and `updatedAt` — timestamps

The application owner is set by the backend. The update route requires company and position and resets omitted status to Applied, so edit requests retain and send complete current values.

## Windows Installation

### Prerequisites

- Node.js and npm
- MongoDB Atlas account and database access
- Git

### 1. Clone and Open the Project

```powershell
git clone <your-repository-url>
cd ApplyFlow
```

### 2. Install Dependencies

Install backend dependencies:

```powershell
cd backend
npm install
```

Install frontend dependencies in a separate terminal:

```powershell
cd frontend
npm install
```

### 3. Configure Backend Environment Variables

Copy `backend/.env.example` to `backend/.env`, then replace placeholders only with values you create or obtain for your own environment.

The backend environment names are:

```dotenv
PORT=5000
MONGODB_URI=<your-mongodb-atlas-uri>
FRONTEND_URL=http://localhost:5173
JWT_SECRET=<your-long-random-secret>
JWT_EXPIRES_IN=1h
DNS_SERVERS=
```

`TEST_MONGODB_URI` is used only by integration tests. It must point to a database name ending in `_test`.

`MONGODB_URI` must not be reused as a fallback for test setup.

### 4. Configure Frontend Environment Variables

Create `frontend/.env.local` using this public configuration placeholder:

```dotenv
VITE_API_URL=http://localhost:5000
```

Do not place database URIs, JWT secrets, MongoDB credentials, or passwords in Vite environment variables. Browser-visible `VITE_*` values must be treated as public.

## Running Locally

Start the backend in one Windows terminal:

```powershell
cd backend
npm run dev
```

The backend uses port `5000` unless `PORT` is changed.

Start the frontend in a second terminal:

```powershell
cd frontend
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## Testing

The integration test suite requires the following test-only environment variable:

```powershell
$env:TEST_MONGODB_URI="<your-isolated-mongodb-test-database-uri>"
cd backend
node --test test/applications.test.js
```

The suite uses `TEST_MONGODB_URI` exclusively and applies database-name, cleanup, and test-record safeguards. Do not point it at a production or shared database.

### Verified Backend Result

The reported integration suite result was:

- **4 tests passed**
- **0 failures**

This result was produced in an environment with `TEST_MONGODB_URI` configured. The result is for the integration suite as reported by the project verification process.

### Frontend Checks

Run these in the frontend directory:

```powershell
npm run lint
npm run build
```

**Verified result:**

- `npm run lint` completed successfully with no findings.
- `npm run build` completed successfully and produced the Vite production bundle.

No browser automation or screenshot verification has been claimed.

## Screenshots

Project screenshots can be added to the repository under `docs/screenshots/`.

Suggested screenshots:

- `docs/screenshots/authentication.png` — Login and registration
- `docs/screenshots/dashboard.png` — Dashboard and statistics
- `docs/screenshots/applications.png` — Application management
- `docs/screenshots/mobile-layout.png` — Responsive mobile layout

Add the corresponding Markdown image references here after the actual screenshot files have been added to the repository.

## AI-Assisted Development

Code0 was used as a coding and verification assistant across several activities:

1. **Backend registration enhancements**
   - Code0 inspected the existing user model and authentication routes, added optional full-name and phone fields, registration validation, and compatible authentication responses.
   - Independently checked: field-specific validation, legacy email/password login, password-hash omission, and scoped test cleanup.
   - Outcome: backend registration support was implemented and included in the verified integration suite.

2. **Frontend authentication foundation**
   - Code0 built the shared API helper, authentication context, sessionStorage restoration, token verification, and login/registration UI.
   - Independently checked: Bearer-token requests, login compatibility, logout/session clearing, and preserved backend contracts.
   - Outcome: authentication and registration phases were implemented with lint/build verification.

3. **Frontend design foundation**
   - Code0 created the dark responsive design system and registration experience from the existing React/Vite stack without adding packages.
   - Independently checked: required registration fields, password strength as informational feedback, terms wording, responsive layout, and reduced-motion behavior.
   - Outcome: a consistent auth UI was delivered and passed frontend lint/build checks.

4. **Dashboard and application CRUD**
   - Code0 added dashboard statistics, recent applications, the application table/mobile cards, search, status filtering, sorting, pagination, and create/edit/delete workflows.
   - Independently checked: existing API response shapes, independent dashboard counts, complete edit payloads, optional PUT semantics, and pagination reset behavior.
   - Outcome: the frontend dashboard and CRUD task was implemented and passed frontend lint/build checks.

5. **Authenticated-page blank-screen bug fix**
   - Code0 traced the `AppShell` crash to an invalid `toUpper()` string operation and replaced it with safe initial formatting.
   - Independently checked: missing, empty, and unexpected full-name/email values.
   - Outcome: the affected file was corrected; frontend lint and build both passed.

Code0 suggestions were treated as implementation assistance. Repository behavior and verification were reviewed against actual source files and available test/build results.

## Known Limitations

- The JWT is stored in `sessionStorage`, so browser JavaScript can access it; this leaves the app exposed to token theft if an XSS vulnerability is present.
- Confirm password and terms acceptance are validated only on the frontend and are not stored by the backend.
- Dashboard statistics use multiple list requests rather than a dedicated statistics endpoint.
- No automated end-to-end browser test suite is configured.
- MongoDB Atlas connectivity and `TEST_MONGODB_URI` setup remain environment-dependent.

## Future Improvements

- Add automated browser and end-to-end tests.
- Add a dedicated, server-side dashboard statistics endpoint.
- Add reminders and application follow-up dates.
- Add document and resume attachment support.
- Improve account-security options, including shorter-lived tokens or secure refresh-token handling.
- Add stronger CSP and XSS protections.
- Add pagination for dashboard activity or dedicated saved views.
