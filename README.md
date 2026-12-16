# ShopSmart AI

ShopSmart AI is a responsive e-commerce demo built with Next.js 16 App Router, React, TypeScript, and Tailwind CSS. Its backend uses Next.js Route Handlers and Node's built-in SQLite support.

## Run locally

Requirements: Node.js 22.5 or newer and npm.

```powershell
npm.cmd install
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000). Useful checks:

```powershell
npm.cmd run lint
npm.cmd run build
```

## Database

The first request to a backend route creates `.data/shopsmart.sqlite` and its tables. No database URL, API key, or external service is required for local development. The SQLite file is ignored by Git and stores the product catalog, user accounts, hashed passwords, sessions, carts, and wishlists. `src/data/products.ts` is the canonical sample catalog and seeds/updates the SQLite products table when the server starts.

The existing browser cart and wishlist are copied to SQLite once on first connection when the corresponding server-side collections are empty. Subsequent cart, wishlist, and account changes are written to SQLite and mirrored to localStorage for a responsive UI.

To keep local data, back up `.data/shopsmart.sqlite` while the app is stopped. Local SQLite is durable across local app restarts, but the filesystem on serverless hosts is generally ephemeral. For production deployment, use a persistent database service and migrate the database layer before deploying; no external database has been configured.

## Backend endpoints

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/products` | `GET` | Product listing with search, category, price, rating, and sort query parameters |
| `/api/cart` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | Read, add, import, update quantity, and remove cart items |
| `/api/wishlist` | `GET`, `POST`, `PUT`, `DELETE` | Read, add, import, and remove wishlist products |
| `/api/auth/me` | `GET` | Return the current signed-in user |
| `/api/auth/register` | `POST` | Create an account and sign in |
| `/api/auth/login` | `POST` | Verify credentials and create a session |
| `/api/auth/logout` | `POST` | Revoke the current session |

Cart and wishlist endpoints support guests using an HTTP-only guest cookie. Successful registration or login merges the guest's cart and wishlist into the account. Authentication passwords are salted and hashed with `scrypt`; session tokens are random, stored hashed in SQLite, and sent as HTTP-only, same-site cookies.

## Frontend routes

- `/` — Home and featured products
- `/products` — Search, filters, and sorting
- `/cart` — Cart quantities and totals
- `/wishlist` — Saved products
- `/login` — Registration, sign-in, and sign-out
- `/assistant` — Product recommendations matched from the local catalog

The assistant uses local product matching, not an external AI service. Checkout and payment processing are not configured.

## Test the backend connection

1. Start the app and open `/products`; choose a category, search, or change sort order. The catalog is loaded from `GET /api/products`.
2. Add a product to the cart or wishlist, reload the page, and verify it remains. The UI syncs with `GET`/mutation requests to `/api/cart` and `/api/wishlist`.
3. On `/login`, register with a valid email and a password of at least eight characters. The account is stored in SQLite; reload to verify the session, then sign out.
4. Add items as a guest, then register or sign in. The guest cart and wishlist are merged into that account.

For a direct API smoke test from PowerShell:

```powershell
Invoke-RestMethod "http://localhost:3000/api/products?category=Books"

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod "http://localhost:3000/api/auth/me" -WebSession $session
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/api/cart" `
  -ContentType "application/json" `
  -Body '{"productId":"audio-001","quantity":1}' `
  -WebSession $session
Invoke-RestMethod "http://localhost:3000/api/cart" -WebSession $session
```
