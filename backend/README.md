# KisanKart Backend REST API

This is the Express REST API backend for KisanKart, written in TypeScript and integrated with PostgreSQL via Prisma ORM.

## Directory Structure

```text
backend/
├── prisma/
│   ├── schema.prisma         # Database tables & relations definition
│   └── seed.ts               # Database populator script with demo data
├── src/
│   ├── config/               # Database client config
│   ├── controllers/          # Endpoint handler functions
│   ├── routes/               # Express API routing mappings
│   ├── app.ts                # Express application wrapper
│   └── server.ts             # Port listener and graceful shutdown setup
├── tests/
│   └── health.test.ts        # Integration health endpoint tests
├── jest.config.js            # Jest testing setup
└── tsconfig.json             # TypeScript compiler settings
```

## Running the Backend

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Apply migrations & seed**:
   ```bash
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```
3. **Start Development Server**:
   ```bash
   npm run dev
   ```
4. **Run Verification Tests**:
   ```bash
   npm run test
   ```
