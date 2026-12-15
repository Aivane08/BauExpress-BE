# BAUExpress Backend

The backend API for **BAUExpress**, a university online ordering system developed to help students order university uniforms, PE uniforms, and academic books.

The system also provides staff with tools to manage orders, review payment submissions, and update order statuses.

## Project Overview

BAUExpress is designed to simplify the ordering and claiming process for students while helping authorized staff manage transactions and inventory.

### Main Features

- Student and staff authentication
- Role-based access control
- Product and product variant management
- Product stock and inventory tracking
- Student order placement
- Order history and status tracking
- PDF order slip generation
- Payment slip image uploads
- Staff payment verification
- Payment approval and rejection with remarks
- Official Receipt (OR) number recording
- Order claiming and completion
- PostgreSQL database integration

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| TypeScript | Backend programming language |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Prisma ORM | Database access and migrations |
| JWT | Authentication |
| bcrypt | Password hashing |
| Multer | File uploads |
| PDFKit | PDF generation |
| Helmet | HTTP security headers |
| CORS | Cross-origin resource sharing |
| Zod | Data validation |

## Project Structure

```text
bauExpress-be/
├── assets/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Requirements

Before running the backend, install the following:

- Node.js and npm
- PostgreSQL
- Git
- Visual Studio Code (recommended)

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Aivane08/BauExpress-BE.git
```

### 2. Open the Backend Directory

```bash
cd BauExpress-BE
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the backend root directory.

```env
PORT=5000
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/bauexpress?schema=public"
JWT_SECRET="your_secure_random_secret"
FRONTEND_URL="http://localhost:8443"
```

Replace the PostgreSQL username and password with your local database credentials.

**Important:** Never upload your `.env` file or expose your database credentials, JWT secret, or other sensitive information in a public repository.

### 5. Generate the Prisma Client

```bash
npx prisma generate
```

### 6. Apply Database Migrations

```bash
npx prisma migrate dev
```

This applies the existing Prisma migrations to your configured PostgreSQL database.

### 7. Start the Development Server

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:5000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server using TSX watch mode |
| `npm run build` | Compiles TypeScript |
| `npm start` | Starts the compiled production server |
| `npm run prisma:generate` | Generates the Prisma Client |
| `npm run prisma:migrate` | Runs Prisma development migrations |
| `npm run prisma:studio` | Opens Prisma Studio |

## API Endpoints

The API uses the following main route groups:

| Route | Description |
|---|---|
| `/` | Backend welcome message |
| `/api/health` | Backend health check |
| `/api/auth` | Authentication endpoints |
| `/api/products` | Product endpoints |
| `/api/orders` | Order and payment-related endpoints |

Most protected endpoints require a valid JWT access token in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Access is restricted according to the authenticated user's role.

## Order Statuses

The system uses the following order statuses:

| Status | Description |
|---|---|
| `TO_PAY` | The student needs to submit payment. |
| `VERIFYING` | The submitted payment is awaiting staff review. |
| `TO_CLAIM` | Payment has been approved and the order is ready for claiming. |
| `CLAIMED` | The order has been claimed. |
| `CANCELLED` | The order has been cancelled. |

### Payment Statuses

| Status | Description |
|---|---|
| `PENDING` | Payment submission is awaiting review. |
| `APPROVED` | Payment has been approved by staff. |
| `REJECTED` | Payment has been rejected by staff. |

## Database

BAUExpress uses PostgreSQL with Prisma ORM.

The database contains the following main models:

- `User`
- `Product`
- `ProductVariant`
- `Order`
- `OrderItem`
- `PaymentSubmission`
- `OrderStatusHistory`

To open Prisma Studio:

```bash
npx prisma studio
```

## Development Notes

- Keep environment variables inside `.env`.
- Do not commit passwords, tokens, or private credentials.
- Run database migrations whenever the Prisma schema changes.
- Generate the Prisma Client after schema changes.
- Verify the backend build before deploying or submitting project updates.

## Project Repository

**GitHub:** https://github.com/Aivane08/BauExpress-BE

---

**BAUExpress Backend**  
Developed as part of the BAUExpress university online ordering system project.