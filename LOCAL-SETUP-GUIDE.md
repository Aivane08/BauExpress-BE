# BAUExpress — Local Setup Guide

This guide explains how to download, configure, and run BAUExpress on your own Windows computer.

BAUExpress has two separate GitHub repositories:

- **Backend:** https://github.com/Aivane08/BauExpress-BE
- **Frontend:** https://github.com/stevenjohndelafuente/bauExpress-fe

You do not need to merge the repositories. The frontend and backend run separately on your computer and communicate through your local network.

---

## 1. Install the required software

Install the following:

1. **Node.js (LTS):** https://nodejs.org/
2. **PostgreSQL:** https://www.postgresql.org/download/
3. **Git:** https://git-scm.com/downloads (only required if you want to clone the repositories)
4. **Visual Studio Code:** https://code.visualstudio.com/ (recommended)

After installing Node.js, open Command Prompt (CMD) and check that Node.js and npm are available:

```cmd
node -v
npm -v
```

If you installed Git, you can also check it:

```cmd
git --version
```

## 2. Download both repositories

Choose either **Option A (Git clone)** or **Option B (ZIP download)**.

### Option A — Clone using Git

Open CMD in the folder where you want to keep the project, then run:

```cmd
git clone https://github.com/Aivane08/BauExpress-BE.git
git clone https://github.com/stevenjohndelafuente/bauExpress-fe.git
```

### Option B — Download ZIP files

For each GitHub repository:

1. Open the repository link.
2. Click the green **Code** button.
3. Select **Download ZIP**.
4. Extract each ZIP file.
5. Keep the extracted frontend and backend folders somewhere easy to find.

The folder names may differ depending on how you downloaded or extracted the repositories. In the steps below, use the actual folder names on your computer.

## 3. Create your local PostgreSQL database

1. Open PostgreSQL (for example, using pgAdmin).
2. Connect to your local PostgreSQL server.
3. Create a database named:

```text
bauexpress
```

4. Remember your PostgreSQL username, password, and port. The usual PostgreSQL port is `5432`.

Each groupmate should use their **own local database**. Your local database and records are not automatically shared with other groupmates.

## 4. Configure the backend

Open the backend folder (`BauExpress-BE`) in VS Code.

Open the VS Code terminal using **Terminal → New Terminal**. Make sure the terminal is in the backend project folder (the folder containing `package.json`).

Install the backend dependencies:

```cmd
npm install
```

### Create the backend `.env` file

In the backend root folder, create a file named `.env` (same folder as `package.json`).

Put the following in it, replacing the example username and password with your own PostgreSQL credentials:

```env
PORT=5000
DATABASE_URL="postgresql://YOUR_POSTGRES_USERNAME:YOUR_POSTGRES_PASSWORD@localhost:5432/bauexpress?schema=public"
JWT_SECRET="replace_this_with_a_long_random_secret"
FRONTEND_URL="http://localhost:8443"
```

**Important:**
- Replace `YOUR_POSTGRES_USERNAME` and `YOUR_POSTGRES_PASSWORD`.
- If your PostgreSQL server uses a different port, change `5432`.
- Use a private, random value for `JWT_SECRET`.
- Do not share your `.env` file or upload it to GitHub.
- Do not put quotation marks around placeholder text when replacing it unless required by the actual value; the example above already shows the expected `.env` format.

### Generate Prisma Client and create the database tables

Run these commands in the backend terminal:

```cmd
npx prisma generate
npx prisma migrate deploy
```

`prisma migrate deploy` applies the migration files included in the repository. It does not create development migrations.

If the repository does not contain the required migration files, stop and contact the project maintainer rather than running `prisma migrate dev` against a shared or important database.

### Start the backend

For local development, run:

```cmd
npm run dev
```

Keep this terminal open while using BAUExpress.

The backend should be available at:

- API base URL: `http://localhost:5000/api`
- Health check: `http://localhost:5000/api/health`

You can open the health-check URL in your browser. A successful response should indicate that the backend is working.

## 5. Configure and start the frontend

Open a **second VS Code window** or a second terminal for the frontend folder (`bauExpress-fe`).

Make sure the terminal is in the frontend project folder (the folder containing its `package.json`).

Install the frontend dependencies:

```cmd
npm install
```

### Check the frontend API URL

The frontend must send API requests to the local backend:

```text
http://localhost:5000/api
```

If the frontend uses an environment file or a configuration file for its API base URL, make sure it points to that address. Do not change the value blindly if the repository already configures it correctly.

### Start the frontend

Run:

```cmd
npm run dev
```

If the Vite terminal displays a different local URL, use the URL it displays. In the current BAUExpress setup, the expected frontend address is:

```text
http://localhost:8443
```

Open that address in your browser.

## 6. Running BAUExpress each time

Whenever you want to use BAUExpress locally:

1. Start PostgreSQL.
2. Open the backend folder in VS Code and run `npm run dev`.
3. Open the frontend folder in another VS Code window or terminal and run `npm run dev`.
4. Open the frontend URL shown by Vite (expected: `http://localhost:8443`).

Both the frontend and backend terminals must remain running while you use the website.

## 7. Important notes about data and accounts

- Each groupmate has a separate local PostgreSQL database.
- Creating a user, product, order, payment submission, or stock change on one computer does not automatically copy it to another computer.
- A newly migrated database may have the database tables but no sample users or product records.
- If the project maintainer provides an approved seed script or database backup, follow the separate instructions supplied with it to populate the local database.
- Do not copy another person's `.env` file or use their database password.
- Uploaded payment-slip files are stored by the backend. Local uploads on one computer are not automatically available on another computer.

## 8. Troubleshooting

### `npm` or `node` is not recognized

Install Node.js LTS, close and reopen CMD or VS Code, then check:

```cmd
node -v
npm -v
```

### Cannot connect to PostgreSQL

Check that:
- PostgreSQL is installed and its server is running.
- The database `bauexpress` exists.
- The username, password, host, and port in the backend `.env` file are correct.

### Prisma reports that the database does not exist

Create the `bauexpress` database in PostgreSQL, verify `DATABASE_URL`, then run:

```cmd
npx prisma migrate deploy
```

### The frontend cannot connect to the backend

Check that:
- The backend terminal is still running.
- The backend health check works at `http://localhost:5000/api/health`.
- The frontend API base URL points to `http://localhost:5000/api`.
- The backend `FRONTEND_URL` matches the frontend's actual local URL (expected: `http://localhost:8443`).

### Port is already in use

Another program may already be using port `5000` (backend) or `8443` (frontend). Close the other development server or ask the project maintainer before changing the configured ports.

### Login or product list is empty

A successful migration creates the database structure, but it may not insert initial users or product data. Ask the project maintainer for the approved seed-data or database-import instructions.

---

## Repository links

- Backend: https://github.com/Aivane08/BauExpress-BE
- Frontend: https://github.com/stevenjohndelafuente/bauExpress-fe

**BAUExpress** — Local development setup guide.
