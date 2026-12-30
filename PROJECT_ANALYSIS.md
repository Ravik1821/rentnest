# RentNest — Project Analysis

## 1. Technology Stack

### Backend
- Node.js + Express 4 (ESM)
- MongoDB + Mongoose 8
- GridFS (via `mongodb` driver)
- Multer 2 (memory storage)
- jsonwebtoken
- bcrypt
- Nodemailer
- cors
- dotenv
- tsx (dev runtime, plain JS files)

### Frontend
- React 19
- Vite 6
- Tailwind CSS 4
- Motion (Framer Motion)
- Lucide React
- TypeScript

## 2. Project Folder Structure

```
rentnest/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── propertyController.js
│   │   ├── bookingController.js
│   │   ├── favoriteController.js
│   │   ├── adminController.js
│   │   └── imageController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── upload.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Property.js
│   │   ├── Booking.js
│   │   ├── Favorite.js
│   │   └── PasswordResetOTP.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── propertyRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── favoriteRoutes.js
│   │   ├── adminRoutes.js
│   │   └── imageRoutes.js
│   ├── services/
│   │   └── imageStorage.js
│   ├── scripts/
│   │   ├── migrate-userIds.js
│   │   ├── migrate-properties.js
│   │   ├── migrate-bookings.js
│   │   └── migrate-favorites.js
│   ├── data/
│   │   └── db.json
│   ├── .env
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
└── frontend/
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── utils/
        │   └── auth.js
        ├── services/
        │   └── api.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Footer.jsx
        │   ├── PropertyCard.jsx
        │   └── ImageViewer.jsx
        └── pages/
            ├── Home.jsx
            ├── Login.jsx
            ├── Register.jsx
            ├── ForgotPassword.jsx
            ├── ResetPassword.jsx
            ├── PropertyList.jsx
            ├── PropertyDetails.jsx
            ├── PropertyForm.jsx
            ├── CustomerDashboard.jsx
            ├── OwnerDashboard.jsx
            └── AdminDashboard.jsx
    ├── .env
    ├── .env.example
    ├── vite.config.ts
    ├── tsconfig.json
    └── package.json
```

## 3. Backend Architecture

- `server.js` — Express app entry. CORS, JSON parser, route mounting, Multer error handler, health check (`/api/health`), MongoDB connection via `connectDB()`.
- `routes/` — Express Router per domain. Mounted at `/api/auth`, `/api/properties`, `/api/bookings`, `/api/favorites`, `/api/admin`, `/api/images`.
- `middleware/`:
  - `auth.js` — `authenticate` (JWT verify, attach `req.user` with `userId`, `name`, `role`), `authorize(roles)` (role guard).
  - `upload.js` — Multer memory storage, MIME/size/count limits, `validateImageUpload` middleware enforcing min 3 images.
- `controllers/` — Async `(req, res)` handlers with try/catch, business logic, model calls, JSON responses.
- `models/` — Mongoose schemas with enums, required fields, defaults, timestamps, pre-save/pre-validate hooks.
- `services/` — GridFS bucket singleton, upload, delete, stream helpers.

## 4. Frontend Architecture

- `App.jsx` — Root component. Holds `user`, `properties`, `favorites`, `loading`, `currentPage`, `routeParams`. Custom state-based router (no React Router). `navigateTo()` switches pages and scrolls to top.
- `pages/` — 11 page components. Rendered via `renderPage()` switch in App.jsx.
- `components/` — Reusable: Navbar, Footer, PropertyCard, ImageViewer.
- `services/api.js` — API wrapper functions defined but **not imported or used** by any page. All pages use inline `fetch()`.
- `utils/auth.js` — `getAuthHeaders()` reads `rentnest_token` from localStorage.
- Auth state persisted in `localStorage` keys: `rentnest_user`, `rentnest_token`.
- Vite proxy: `/api` → `http://localhost:3000`.

## 5. MongoDB + Mongoose

- MongoDB is the only database.
- Mongoose 8 is the ODM.
- All `_id` fields are explicitly `String` type (not ObjectId), generated as prefix + random chars.
- Schemas define enums, required fields, defaults, and timestamps.
- Pre-save/pre-validate hooks used for password hashing and userId generation.
- `backend/data/db.json` exists as legacy seed data but is **not used** by the running backend.

## 6. User Model and userId

### `_id`
- MongoDB document ID.
- Generated in controller as prefix (`u_`, `p_`, `b_`, `f_`) + 9 random chars via `Math.random().toString(36).substr(2, 9)`.
- Used for DB lookups.

### `userId`
- Application-level identifier.
- Format: `USR_XXXXXXXXXX` (12 uppercase hex chars).
- Auto-generated in `pre('validate')` hook via `crypto.randomBytes(6)`.
- Unique, indexed.
- Stored in JWT payload.
- Used for auth/authz and foreign keys.

### User Fields
| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | String | Yes | prefix + 9 random chars |
| `userId` | String | Yes | `USR_` + 12 hex, auto-generated |
| `name` | String | Yes | |
| `email` | String | Yes | Unique |
| `password` | String | Yes | bcrypt 10 rounds |
| `role` | String | No | `Customer` / `Owner` / `Admin`, default `Customer` |
| `phone` | String | Yes | |
| `passwordResetOtp` | String | No | Hashed OTP |
| `passwordResetOtpExpires` | Date | No | 10 min expiry |
| `resetPasswordToken` | String | No | Hashed reset token |
| `resetPasswordExpires` | Date | No | 5 min expiry |

## 7. Authentication

- Registration: `POST /api/auth/register` — creates user with generated `userId` and `_id`, returns JWT + user.
- Login: `POST /api/auth/login` — verifies email/password, returns JWT + user.
- JWT payload: `{ userId, name, role }`. Expires: 7 days.
- `authenticate` middleware extracts Bearer token, verifies JWT, looks up user by `userId`, attaches `req.user`.
- Logout: frontend removes localStorage keys. No server-side invalidation.
- No HttpOnly cookies. Token stored in `localStorage`.

## 8. Authorization and Roles

| Role | Permissions |
|---|---|
| Customer | Browse, search, view, favorite, book visits, view own bookings |
| Owner | All Customer + add/edit/delete own properties, view/approve/reject bookings for own properties |
| Admin | All permissions. Edit/delete any property, manage all users, approve/reject listings |

- `authorize(['Admin'])` middleware guards admin routes.
- Controllers enforce ownership: `property.ownerId !== req.user.userId` checks.
- Admin special rule: `delete updateData.ownerId;` preserves original owner when admin edits.

## 9. Admin Flow

1. Login → AdminDashboardPage.
2. Stats cards: users, properties, bookings.
3. **Users tab**: table of all users. Delete non-admin users (cascades properties/bookings/favorites).
4. **Properties tab**: table with owner info. Actions:
   - Edit (opens PropertyFormPage, ownerId preserved).
   - Approve (sets `Available`, clears `rejectionMessage`).
   - Reject (modal with optional message, max 1000 chars, sets `Rejected`).
   - Purge (deletes property + bookings + favorites + GridFS images).

## 10. Owner Flow

1. Register as Owner → OwnerDashboardPage.
2. Add Property → PropertyFormPage → upload 3-13 images → GridFS → `Available`.
3. Admin reviews: Approve or Reject.
4. Owner sees status in dashboard. Rejected properties show rejection message.
5. Owner can edit properties. Form loads current status. Owner can modify status.
6. Visit Requests tab: approve/reject bookings.
7. Delete own properties.

## 11. Customer Flow

1. Register as Customer → CustomerDashboardPage.
2. Browse: Home, PropertyList, PropertyDetails.
3. Search/filter: city, type, bedrooms, rent.
4. Favorite properties (heart button).
5. Book site visit (date, time, optional message).
6. Dashboard tabs: My Visit Bookings, Saved Favorites, My Profile Info.

## 12. Property Flow

1. **Create**: Owner submits FormData → Multer memory → GridFS upload → Property.create() with `status: 'Available'`.
2. **Review**: Admin sees in dashboard.
3. **Approve/Reject**: Admin changes status.
4. **Edit**: Owner or Admin loads form, modifies fields/images, submits. Backend handles image add/remove in GridFS. Admin edit strips `ownerId` from update.
5. **Delete**: Owner or Admin deletes. Cascades to bookings, favorites, GridFS files.

## 13. Property Image Upload

- Frontend: `PropertyForm.jsx` uses `<input type="file" multiple accept="image/jpeg,image/png,image/webp">`.
- Client-side validation: type, size (3MB), count (3-13).
- Preview via `URL.createObjectURL()`.
- Submit as `FormData` with `files` field name.
- Backend: Multer `memoryStorage` → `req.files` buffers.
- Each buffer uploaded to GridFS via `uploadImageToGridFS()`.
- GridFS file `_id` strings stored in `Property.images`.
- On failure, uploaded GridFS files are cleaned up.

## 14. Multer

- Storage: `multer.memoryStorage()` — files kept as buffers in `req.files`.
- Limits: `fileSize: 3 * 1024 * 1024`, `files: 13`.
- File filter: `image/jpeg`, `image/png`, `image/webp` only.
- Error handling in `server.js`: `LIMIT_FILE_SIZE` → 400, `LIMIT_FILE_COUNT` / `LIMIT_UNEXPECTED_FILE` → 400.

## 15. GridFS

- Bucket name: `property_images`.
- Collections: `property_images.files`, `property_images.chunks`.
- Used exclusively for property images.
- `uploadImageToGridFS(buffer, filename, contentType)` — returns GridFS file doc.
- `deleteImageFromGridFS(fileId)` — deletes by ObjectId.
- `serveImage` in `imageController.js` — streams file via `bucket.openDownloadStream()`.
- Why GridFS: avoids Base64 bloat in Property documents, keeps storage self-contained, supports streaming.

## 16. Booking Flow

1. Customer clicks Book → modal (date, time, message).
2. `POST /api/bookings/book` — `customerId` from `req.user.userId`, `ownerId` from property.
3. Status: `Pending`.
4. Owner views requests via `GET /api/bookings/owner/:ownerId`.
5. Owner approves/rejects via `PUT /api/bookings/:id/status`.
6. Customer views history via `GET /api/bookings/customer/:customerId`.
7. Only `Approved` or `Rejected` allowed. Owner-only authorization.

## 17. Favorite Flow

1. Customer clicks heart → `POST /api/favorites/add` with `propertyId`.
2. Backend checks duplicate, creates Favorite.
3. Remove → `POST /api/favorites/remove`.
4. Get → `GET /api/favorites/user/:userId`.
5. Frontend refetches full list after add to populate nested property data.

## 18. Forgot Password

1. `POST /api/auth/forgot-password` with email.
2. Backend finds user. If non-Admin: generates 6-digit OTP, hashes with bcrypt, stores `passwordResetOtp` + `passwordResetOtpExpires` (10 min).
3. Attempts email via Nodemailer.
4. Returns generic message (no email existence leak).
5. Frontend: user enters OTP → `POST /api/auth/verify-reset-otp`.
6. Backend verifies OTP, generates 32-byte `resetPasswordToken` (hashed, 5 min expiry), clears OTP fields.
7. Frontend: user enters new password → `POST /api/auth/reset-password`.
8. Backend finds user by valid reset token, hashes new password, updates user, clears reset fields.

## 19. OTP

- 6-digit numeric: `crypto.randomInt(100000, 999999)`.
- Stored hashed (bcrypt 10 rounds) on User document.
- Expiry: 10 minutes.
- Reset token: 32 random bytes hex, stored hashed.
- Reset token expiry: 5 minutes.
- `PasswordResetOTP` Mongoose model exists but is **unused** (dead code).

## 20. Email/SMTP

- Nodemailer used for OTP emails.
- Config via env vars: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`.
- If any missing, email sending is disabled with a warning. OTP flow still works.
- Email content: plain text with OTP, 10-minute validity, security notice.

## 21. API Routes

| Method | Path | Auth | Role | Purpose |
|---|---|---|---|---|
| POST | `/api/auth/register` | No | — | Register user |
| POST | `/api/auth/login` | No | — | Login |
| POST | `/api/auth/forgot-password` | No | — | Request OTP |
| POST | `/api/auth/verify-reset-otp` | No | — | Verify OTP |
| POST | `/api/auth/reset-password` | No | — | Reset password |
| POST | `/api/properties/add` | Yes | Owner/Admin | Create property |
| GET | `/api/properties/all` | No | — | List all properties |
| GET | `/api/properties/search` | No | — | Search/filter properties |
| GET | `/api/properties/:id` | No | — | Get single property |
| PUT | `/api/properties/:id` | Yes | Owner/Admin | Update property |
| POST | `/api/properties/:id/delete` | Yes | Owner/Admin | Delete property |
| POST | `/api/bookings/book` | Yes | Customer | Create booking |
| GET | `/api/bookings/customer/:customerId` | Yes | Customer | Get customer bookings |
| GET | `/api/bookings/owner/:ownerId` | Yes | Owner | Get owner requests |
| PUT | `/api/bookings/:id/status` | Yes | Owner | Update booking status |
| POST | `/api/favorites/add` | Yes | Customer | Add favorite |
| POST | `/api/favorites/remove` | Yes | Customer | Remove favorite |
| GET | `/api/favorites/user/:userId` | Yes | Customer | Get favorites |
| GET | `/api/admin/stats` | Yes | Admin | Get stats |
| GET | `/api/admin/users` | Yes | Admin | Get all users |
| DELETE | `/api/admin/user/:id` | Yes | Admin | Delete user |
| GET | `/api/admin/properties` | Yes | Admin | Get all properties |
| PATCH | `/api/admin/properties/:id/approve` | Yes | Admin | Approve property |
| PATCH | `/api/admin/properties/:id/reject` | Yes | Admin | Reject property |
| DELETE | `/api/admin/property/:id` | Yes | Admin | Delete property |
| GET | `/api/images/:imageId` | No | — | Stream image from GridFS |
| GET | `/api/health` | No | — | Health check |

## 22. Security

- **Passwords**: bcrypt hashed (10 rounds). Never returned in API responses.
- **JWT**: Signed with `JWT_SECRET` (falls back to hardcoded default if env missing). 7-day expiry.
- **Authentication**: `authenticate` middleware on all protected routes.
- **Authorization**: `authorize(['Admin'])` on admin routes. Ownership checks in controllers.
- **CORS**: Configured with `FRONTEND_URL` origin, `credentials: true`.
- **Input validation**: Basic required-field checks. No sanitization library.
- **File validation**: Multer MIME type, size, count limits.
- **No rate limiting** on any endpoint.
- **No helmet** — no security headers.
- **No cookie-parser** — no HttpOnly cookies.
- **JWT in localStorage** — vulnerable to XSS.
- **SMTP credentials** stored in `backend/.env` — must not be committed.

## 23. Validation

### Frontend
- Property form: required fields, numeric checks, image count/type/size, status radio.
- Booking: date/time required, min date is today.
- Password reset: min 6 chars, match confirmation.
- Auth pages: required fields, email format.

### Backend
- Auth: required fields, email uniqueness, role enum (`Customer`/`Owner` only for register).
- Property: required fields, enum types, min 3 images, max 13, max 3MB each, allowed MIME types.
- Booking: required propertyId/customerId/date/time, valid status values (`Approved`/`Rejected`).
- Favorite: required userId/propertyId, duplicate check.
- Admin: rejection message max 1000 chars, string type.
- Multer error handler catches file size/count/type errors globally.

## 24. Environment Variables

### Backend (`.env`)
| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | Server port (default 3000) |
| `FRONTEND_URL` | No | CORS origin (default http://localhost:5173) |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | No | JWT signing secret (fallback: hardcoded default) |
| `SMTP_HOST` | No | SMTP server host |
| `SMTP_PORT` | No | SMTP server port |
| `SMTP_USER` | No | SMTP username |
| `SMTP_PASSWORD` | No | SMTP password |
| `MAIL_FROM` | No | Sender email address |

### Frontend (`.env`)
| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_URL` | No | API base URL (default `/api` via proxy) |

## 25. Important Observations / Inconsistencies

1. **Dead code**: `backend/models/PasswordResetOTP.js` is defined but never imported or used. OTP is stored directly on User document instead.
2. **Unused service file**: `frontend/src/services/api.js` defines API functions but no page component imports or uses them. All pages use inline `fetch()`.
3. **No rate limiting**: Auth endpoints (login, register, forgot-password) have no brute-force protection.
4. **Default JWT secret**: Falls back to `'your-secret-key-change-in-production'` if `JWT_SECRET` is not set.
5. **localStorage tokens**: JWT stored in localStorage, not HttpOnly cookies. XSS risk.
6. **No input sanitization**: No express-validator, joi, or similar. Only basic checks.
7. **Password reset email failure silent**: If SMTP fails, OTP is stored but user cannot receive it. No frontend indication.
8. **Property status behavior**: When owner edits a rejected property, the form loads the current `Rejected` status. Owner can submit with status unchanged or modify it. There is no automatic status reset on edit.
9. **Admin delete user cascades**: Deleting an Owner deletes their properties, bookings, and favorites. Deleting a Customer deletes their bookings and favorites. This is correct.
10. **Frontend profile note**: CustomerDashboard profile tab contains a note saying "accounts are persistently saved in server-side JSON file configurations" — this is **incorrect**; the app uses MongoDB.
11. **No pagination**: All list endpoints return full datasets.
12. **No request logging**: No morgan or similar request logger.
13. **`tsx` in backend**: Backend uses ESM (`"type": "module"`) and `tsx` for dev, but code is plain JS, not TypeScript.
14. **Migration scripts**: Four migration scripts exist to convert legacy `_id` references to `userId` values in users, properties, bookings, and favorites collections.
15. **Legacy data file**: `backend/data/db.json` contains seed data with plaintext passwords and old-style `_id` values (e.g., `u_owner1`, `p1`). This file is not used by the backend at runtime.
16. **Backend lint**: `npm run lint` runs `echo 'Skipping linting'` — no actual linting.
17. **Frontend typecheck**: Uses `tsc --noEmit` for type checking (no build step needed for type checking since frontend is mostly JSX with TS config).
