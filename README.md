# RentNest

**RentNest** is a website where people can find houses to rent, post houses for rent, and manage everything easily.

---

## Who Uses RentNest?

There are **three** types of people who use this website:

| Role | Who Are They? | What Do They Do? |
|---|---|---|
|  **Customer** | Someone looking for a house to rent | Search houses, save favorites, book visits |
|  **Owner** | Someone who owns a house and wants to rent it | Post houses, manage listings, approve visit requests |
|  **Admin** | The person who runs the website | Approve listings, manage users, delete fake listings |

---

## What Can Each Person Do?

### Customer
1. **Sign up** with name, email, phone, and password
2. **Browse** available houses on the home page
3. **Search** by city, house type, number of bedrooms, and budget
4. **Save favorites** by clicking the heart 
5. **Book a visit** — pick a date and time to see the house
6. **Review a house** — give 1–5 stars and write what they thought (no booking needed), then edit or delete their own review
7. **Report a review** — flag somebody else's review that is abusive or fake
8. **Dashboard** — see all bookings and saved houses

### Owner
1. **Sign up** as an Owner
2. **Post a new house** — add photos, rent, deposit, address, etc.
3. **See booking requests** from customers who want to visit
4. **Approve or reject** visit requests
5. **Edit a listing** — from *My Properties* press **Edit** to change the title, description, type, rent, deposit, city, address, bedrooms, bathrooms, furnishing, contact number, availability, and the photos
6. **Add or remove listing photos** while editing (minimum 3, maximum 13)
7. **Delete** their own listings

###  Admin
1. **See statistics** — total users, total houses, total bookings
2. **Manage users** — delete any user account
3. **Manage listings** — edit, approve, reject, or delete any house listing
4. **Approve a house** — make it visible to everyone
5. **Reject a house** — hide it and tell the owner why
6. **Moderate reviews** — see every review, spot flagged ones and reported ones, and remove anything inappropriate

---

## What Is a "Property"?

A **Property** (or "Listing") is a house or room available for rent. It has:

-  **Type**: House, Flat, Apartment, PG, or Hostel
-  **Rent**: Monthly rent in rupees (₹)
-  **Deposit**: Security deposit amount
-  **City & Address**: Where the house is located
-  **Bedrooms & Bathrooms**: Number of rooms
-  **Photos**: 3 to 13 images of the house
-  **Contact Number**: How to reach the owner
-  **Status**: Available, Rented, or Rejected

---

## How Does It Work? (Step by Step)

### 1. Owner Posts a House
```
Owner fills form → Uploads photos → Clicks "Post"
↓
Photos go to cloud storage (GridFS)
↓
House is saved in database with status: "Available"
↓
Admin sees it in dashboard
```

### 2. Admin Reviews the House
```
Admin looks at the house
↓
Admin can:
   Approve → House stays "Available" (everyone can see it)
   Reject → House becomes "Rejected" (owner gets a reason)
```

### 3. Customer Finds a House
```
Customer searches by city, type, bedrooms, budget
↓
Customer sees a list of houses
↓
Customer clicks a house to see details and photos
```

### 4. Customer Books a Visit
```
Customer clicks "Book Site Visit"
↓
Picks date, time, and writes a message
↓
Request goes to the Owner
```

### 5. Owner Approves or Rejects Visit
```
Owner sees the request in dashboard
↓
Owner clicks:
   Approve → Customer gets owner's contact details
   Reject → Customer sees it's rejected
```

### 6. Customer Saves Favorites
```
Customer clicks heart on any house
↓
House is saved in "My Favorites"
↓
Customer can see all saved houses in dashboard
```

---

##  How Does Login Work?

1. User enters **email** and **password**
2. Website checks if the email exists
3. Website checks if the password is correct (using `bcrypt`)
4. If correct, website gives a **token** (like a magic key)
5. This token is saved in the browser
6. Every time the user clicks something, the token is sent to prove who they are
7. Forgot password? User gets a **6-digit OTP** on email, enters it, and sets a new password

---

##  Where Is Data Stored?

**MongoDB** — a big, safe database on the server.

- **Users** table: stores name, email, password, role, phone
- **Properties** table: stores house details and photo IDs
- **Bookings** table: stores visit requests with date, time, and status
- **Favorites** table: stores which customer liked which house

**Photos** are stored separately in **GridFS** (a special file storage system inside MongoDB).

---

## 🛠️ Technology Used

### Backend (The Brain)
- **Node.js + Express** — runs the server and handles requests
- **MongoDB + Mongoose** — stores all data
- **GridFS** — stores photos
- **JWT** — gives users a "magic key" token after login
- **bcrypt** — locks passwords safely
- **Nodemailer** — sends OTP emails for password reset
- **Multer** — handles photo uploads

### Frontend (The Face)
- **React 19** — builds the user interface
- **Vite 6** — runs the development server
- **Tailwind CSS 4** — makes the website look beautiful
- **Lucide React** — provides cute icons
- **Motion** — adds smooth animations

---

##  Folder Structure (Simplified)

```
rentnest/
├── backend/                    ← The brain (server)
│   ├── server.js               ← Starts the server
│   ├── config/db.js            ← Connects to database
│   ├── controllers/            ← Does the actual work
│   ├── middleware/              ← Checks permissions and uploads files
│   ├── models/                  ← Defines how data looks
│   ├── routes/                  ← Decides which controller to call
│   └── services/                ← Helper functions (like GridFS)
│
└── frontend/                   ← The face (what users see)
    └── src/
        ├── App.jsx             ← Main page that switches between screens
        ├── pages/              ← All the different pages
        │   ├── Home.jsx        ← The main page
        │   ├── Login.jsx       ← Sign in page
        │   ├── Register.jsx    ← Create account page
        │   ├── PropertyList.jsx← List of all houses
        │   ├── PropertyDetails.jsx← One house's details
        │   ├── PropertyForm.jsx← Form to add/edit a house
        │   ├── CustomerDashboard.jsx← Customer's personal page
        │   ├── OwnerDashboard.jsx← Owner's personal page
        │   └── AdminDashboard.jsx← Admin's personal page
        ├── components/         ← Reusable small parts (Navbar, Footer, etc.)
        └── services/           ← API helper functions
```

---

##  How to Run This Project

### Step 1: Install Dependencies

```bash
# Install backend packages
cd backend
npm install

# Install frontend packages
cd ../frontend
npm install
```

### Step 2: Set Up Environment Variables

**Backend** — Create `backend/.env` file:
```
PORT=3000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/rentnest
JWT_SECRET=your-secret-key-change-in-production
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
MAIL_FROM=RentNest <no-reply@rentnest.com>
ADMIN_EMAIL=admin@rentnest.com
ADMIN_PASSWORD=change-this-password
ADMIN_NAME=Admin
ADMIN_PHONE=0000000000
```

**Frontend** — Create `frontend/.env` file:
```
VITE_API_URL=http://localhost:3000/api
```

### Step 3: Start the Backend

```bash
cd backend
npm run dev
```

You should see: `RentNest backend is listening at http://localhost:3000`

<details>
<summary>How the Admin account is created (no manual seeding needed)</summary>

The backend checks the database on every startup, right after it connects to MongoDB
and before it starts listening:

1. If an **Admin** account already exists, nothing happens — no user is created,
   changed, or reset.
2. If **no** Admin exists (a brand new / empty database), exactly **one** Admin is
   created automatically using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`.
   It is created through the normal `User` model, so the password is hashed with the
   same bcrypt logic as sign-up, and the `USR_...` id is generated the same way.
3. If the Admin cannot be created (for example `ADMIN_EMAIL` is already used by a
   Customer/Owner account), the backend prints the reason and stops instead of
   starting a website that nobody can moderate.

Sign in to the admin dashboard at **http://localhost:5173/login** with `ADMIN_EMAIL`
and `ADMIN_PASSWORD`.

These variables are **backend only** — they are never sent to the frontend.
If `ADMIN_PASSWORD` is not set, a development default (`Admin@12345`) is used and the
backend logs a warning, so **always set a real `ADMIN_PASSWORD` before deploying**.
For safety, change the default password after the first login on a shared deployment.

</details>

### Step 4: Start the Frontend

Open a new terminal window:

```bash
cd frontend
npm run dev
```

You should see something like: `Local: http://localhost:5173`

### Step 5: Open in Browser

Go to: **http://localhost:5173**

---

##  How Do Frontend and Backend Talk?

```
┌─────────────┐      Click/Type       ┌─────────────┐
│   Browser   │ ────────────────────▶ │   Frontend  │
│  (React)    │ ◀──────────────────── │  (React.js) │
└─────────────┘      Shows Page        └──────┬──────┘
                                                │
                                          fetch('/api/...')
                                                │
                                                ▼
┌─────────────┐      HTTP Request      ┌─────────────┐
│   Frontend  │ ────────────────────▶ │   Backend   │
│  (Vite)     │ ◀──────────────────── │  (Express)  │
└─────────────┘      JSON Response     └──────┬──────┘
                                                │
                                            MongoDB
                                            (Database)
```

1. User clicks a button on the website
2. Frontend sends a message to Backend (like "please show all houses")
3. Backend checks if the user is allowed to see this
4. Backend asks MongoDB for the data
5. MongoDB sends the data back
6. Backend sends the data to Frontend
7. Frontend shows it on the screen

---

## All the "Doors" (API Endpoints)

The frontend knocks on these "doors" to get things done:

###  Authentication (Sign Up / Sign In)
| Door | What It Does |
|---|---|
| `POST /api/auth/register` | Create a new account |
| `POST /api/auth/login` | Sign in and get a token |
| `POST /api/auth/forgot-password` | Request password reset OTP |
| `POST /api/auth/verify-reset-otp` | Verify the OTP |
| `POST /api/auth/reset-password` | Set a new password |

###  Properties (Houses)
| Door | What It Does |
|---|---|
| `POST /api/properties/add` | Owner posts a new house |
| `GET /api/properties/all` | See all houses |
| `GET /api/properties/search` | Search houses by filters |
| `GET /api/properties/:id` | See one house's details |
| `PUT /api/properties/:id` | Edit a house |
| `PUT /api/properties/:id` | Edit a house you own (any field + photos) |
| `GET /api/properties/:id/manage` | Load a house for editing (owner/admin only, includes the contact number) |
| `POST /api/properties/:id/delete` | Delete a house |

###  Bookings (Visit Requests)
| Door | What It Does |
|---|---|
| `POST /api/bookings/book` | Customer requests a visit |
| `GET /api/bookings/customer/:id` | Customer sees their bookings |
| `GET /api/bookings/owner/:id` | Owner sees visit requests |
| `PUT /api/bookings/:id/status` | Owner approves/rejects a visit |

###  Favorites (Saved Houses)
| Door | What It Does |
|---|---|
| `POST /api/favorites/add` | Save a house to favorites |
| `POST /api/favorites/remove` | Remove from favorites |
| `GET /api/favorites/user/:id` | See all saved houses |

###  Reviews (Property Ratings)
| Door | What It Does |
|---|---|
| `GET /api/properties/:id/reviews` | See a house's reviews + average rating (guests welcome) |
| `POST /api/properties/:id/reviews` | Write a review (1–5 stars + text) |
| `PUT /api/reviews/:reviewId` | Edit your own review |
| `DELETE /api/reviews/:reviewId` | Delete your own review |
| `POST /api/reviews/:reviewId/report` | Report somebody else's review |
| `GET /api/admin/reviews` | See all reviews for moderation (`?flagged=true`, `?reportedOnly=true`) |
| `DELETE /api/admin/review/:id` | Remove an inappropriate review |

Only the owner of a listing (or an admin) can open the edit page, and the backend
re-checks that on every request. A listing's `id` and `owner` can never be changed
through the edit form, and a rejected listing stays rejected until an admin approves
it again.

No booking is needed to review a house — any signed-in user can share their
experience. One review per user per house (the database blocks duplicates), and
the author can edit or delete it. Repeat reports, repeated review text and bursts
of submissions are only *flagged* for the admin; nothing is removed automatically.

###  Admin (Website Manager)
| Door | What It Does |
|---|---|
| `GET /api/admin/stats` | See total users, houses, bookings |
| `GET /api/admin/users` | See all users |
| `DELETE /api/admin/user/:id` | Delete a user |
| `GET /api/admin/properties` | See all houses |
| `PATCH /api/admin/properties/:id/approve` | Approve a house |
| `PATCH /api/admin/properties/:id/reject` | Reject a house |
| `DELETE /api/admin/property/:id` | Delete a house |

###  Images (Photos)
| Door | What It Does |
|---|---|
| `GET /api/images/:id` | Show a house photo |

###  Health Check
| Door | What It Does |
|---|---|
| `GET /api/health` | Check if backend is running |

---

##  How Is the Website Protected?

-  **Passwords** are locked with a special key (`bcrypt`) — even if someone steals the database, they can't read the passwords
-  **Tokens (JWT)** are given after login — like a visitor badge that proves who you are
-  **Permission checks** — only Owners can edit their own houses, only Admins can delete users
-  **Photo safety** — photos are uploaded safely and stored separately

---

##  Important Notes

1. This is a **student project** (MCA Minor Project)
2. The **frontend** runs on port **5173**
3. The **backend** runs on port **3000**
4. You need **MongoDB** running locally or a MongoDB Atlas connection
5. For **password reset emails**, you need to configure Gmail SMTP settings
6. The website works best on **Chrome, Firefox, or Edge**

---

##  Known Issues (We Know About Them!)

- No "rate limiting" — login can be tried many times very fast
- Token is stored in browser storage (not the safest, but simple)
- No pagination — if there are thousands of houses, it might be slow
- The backend lint command is skipped (just prints a message)

---

