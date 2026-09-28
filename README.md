# KisanKart — Multi-Vendor Agriculture E-Commerce Platform

KisanKart is a multi-vendor agriculture e-commerce platform designed to connect farmers with sellers of agricultural products such as seeds, fertilizers, farming tools, machinery, and crop-related products.


The system provides separate interfaces for farmers, sellers, and administrators, with a centralized backend and PostgreSQL database.

---

## 1. Project Overview

KisanKart consists of three main applications:

- **Farmer Mobile App** — Browse products, manage cart, place orders, make payments, and track orders.
- **Seller Portal** — Manage products, inventory, orders, and seller-related operations.
- **Admin Portal** — Manage users, sellers, products, categories, and administrative operations.

The applications communicate with a centralized Node.js/Express REST API.

---

## 2. Main Features

### Farmer

- Farmer registration and login
- SMS OTP verification
- Forgot password with SMS OTP
- Product browsing
- Product categories
- Product search
- Product details
- Shopping cart
- Wishlist
- Address management
- Cash on Delivery
- Razorpay payment integration
- Order placement
- Order history
- Order status tracking
- User profile management

### Seller

- Seller registration/login
- Seller dashboard
- Product management
- Inventory management
- Order management
- Product and sales-related information

### Admin

- Admin authentication
- User management
- Seller management
- Seller verification
- Product management
- Category and subcategory management
- Order management
- Administrative dashboard and analytics

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Farmer Mobile App | React Native, Expo, TypeScript |
| Seller Portal | React.js, TypeScript, Vite |
| Admin Portal | React.js, TypeScript, Vite |
| Backend | Node.js, Express.js, TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| Production Database | Neon PostgreSQL |
| Authentication | JWT, bcrypt, Role-Based Access Control |
| SMS OTP | Message Central |
| Payment Gateway | Razorpay |
| API Communication | REST API |
| Version Control | Git & GitHub |

---

## 4. System Architecture

```text
                    ┌──────────────────────┐
                    │      KisanKart       │
                    │      Platform        │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
       ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
       │   Farmer    │  │   Seller    │  │    Admin    │
       │ Mobile App  │  │   Portal    │  │   Portal    │
       └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
              │                │                │
              └────────────────┼────────────────┘
                               ▼
                    ┌──────────────────────┐
                    │   Node.js + Express  │
                    │      REST API        │
                    └──────────┬───────────┘
                               │
                 ┌─────────────┼─────────────┐
                 │             │             │
                 ▼             ▼             ▼
          ┌────────────┐ ┌───────────┐ ┌────────────┐
          │ PostgreSQL │ │ Message   │ │  Razorpay  │
          │   / Neon   │ │  Central  │ │  Payments  │
          └────────────┘ └───────────┘ └────────────┘