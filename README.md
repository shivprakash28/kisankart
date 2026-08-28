# KisanKart — Multi-Vendor Agriculture E-Commerce and Farmer Services

KisanKart is a comprehensive digital marketplace designed to connect farmers directly with verified sellers of agricultural inputs (seeds, fertilizers, tools, machinery, and crop protection items).

---

## 1. Project Directory Structure

The project is structured as a modular workspace containing the backend service and three frontends:

```text
KisanKart/
├── backend/                  # Node.js + Express + Prisma + PostgreSQL (REST API)
├── seller-portal/            # React.js + TypeScript + Vite + Vanilla CSS (Web App)
├── admin-portal/             # React.js + TypeScript + Vite + Vanilla CSS (Web App)
├── farmer-mobile/            # React Native + TypeScript + Expo (Mobile App)
└── README.md                 # Project root documentation
```

---

## 2. Technology Stack

* **Farmer Mobile App**: React Native (Expo) & TypeScript
* **Seller Portal**: React.js & TypeScript (Vite) & Vanilla CSS
* **Admin Portal**: React.js & TypeScript (Vite) & Vanilla CSS
* **Backend**: Node.js & Express & TypeScript
* **Database**: PostgreSQL (Prisma ORM)
* **Auth**: JWT & Role-Based Access Control (RBAC) & bcrypt
* **Integrations**: Razorpay (Payment sandbox), AWS S3 (Storage), Firebase FCM (Notifications)
* **Testing**: Jest & Supertest

---

## 3. Database Schema Overview

The database uses PostgreSQL managed via Prisma. The schema includes 19 entities:
* **Core Users**: `User`, `FarmerProfile`, `SellerProfile`, `SellerVerification`, `Address`
* **Inventory & Catalog**: `Category`, `Subcategory`, `Product`, `ProductImage`, `Inventory`
* **Transactions & Shopper Session**: `Cart`, `CartItem`, `Wishlist`, `WishlistItem`, `Order`, `OrderItem`, `Payment`
* **Social & System**: `Review`, `Notification`

---

## 4. Setup and Installation

### Prerequisites
* Node.js (v18+ recommended)
* PostgreSQL (Running on port 5432)

### Step 1: Clone and Configure Environment
Copy `.env.example` to `.env` in `backend/` and modify it with your local credentials.

### Step 2: Database Setup & Migrations
Navigate to `backend/` and execute:
```bash
npm install
npx prisma migrate dev --name init
npm run prisma:seed
```

### Step 3: Run Services
* **Backend API** (Port 5000):
  ```bash
  cd backend && npm run dev
  ```
* **Seller Portal** (Port 5173):
  ```bash
  cd seller-portal && npm install && npm run dev
  ```
* **Admin Portal** (Port 5174):
  ```bash
  cd admin-portal && npm install && npm run dev
  ```
* **Farmer Mobile**:
  ```bash
  cd farmer-mobile && npm install && npm start
  ```
