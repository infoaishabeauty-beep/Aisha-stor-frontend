# Aisha Beauty — Changed Files

Generated: 2026-11-01
Branch: `local-dev` (both repos)
Repos:
- Frontend: https://github.com/infoaishabeauty-beep/Aisha-stor-frontend
- Backend: https://github.com/infoaishabeauty-beep/Aisha-stor-backend

This file lists every file changed on `local-dev` compared with `main`, including
uncommitted files. It covers the Stripe/demo payment flow, auth/profile checkout
gating, responsive UI, admin user/customer removal, and the new wishlist/support/
supplier pages.

---

## Frontend — modified

| File | What changed |
| --- | --- |
| `frontend/.env` | Local dev URLs (`localhost:5000`, `localhost:8888`, local MongoDB). |
| `frontend/public/admin.html` | Admin nav for Messages/Suppliers, new sections, Customer Pages quick links, store page links. |
| `frontend/public/cart-login.html` | `?redirect=` / `?signup=1` flow, header links, wishlist script. |
| `frontend/public/cart-products.html` | Checkout gating (login/profile), header links, wishlist. |
| `frontend/public/cart.html` | Legacy cart template links updated. |
| `frontend/public/categories.html` | Header/footer links, wishlist script. |
| `frontend/public/css/admin.css` | Status badges (new/read/replied/closed/approved/rejected), approve/reject buttons, Customer Pages grid. |
| `frontend/public/css/responsive.css` | Full responsive layer (added on this branch). |
| `frontend/public/css/style.css` | Wishlist heart button styles on product cards. |
| `frontend/public/index.html` | Header/footer links, wishlist count, wishlist script. |
| `frontend/public/js/admin.js` | Admin customer removal, message/supplier/notification loaders, reply/approve/reject/delete actions. |
| `frontend/public/js/categories.js` | API base + links. |
| `frontend/public/js/main.js` | API base + links. |
| `frontend/public/js/new-arrivals.js` | API base + links. |
| `frontend/public/js/sale.js` | API base + links. |
| `frontend/public/js/shop.js` | API base + links. |
| `frontend/public/new-arrivals.html` | Header/footer links, wishlist. |
| `frontend/public/order-success.html` | Payment success state, links, wishlist. |
| `frontend/public/orders.html` | Payment status badge, links. |
| `frontend/public/payment.html` | Stripe Elements + demo payment page (added on this branch). |
| `frontend/public/profile.html` | Auth/profile save flow, `?complete=1` + `?redirect=`, header refresh. |
| `frontend/public/sale.html` | Header/footer links, wishlist. |
| `frontend/public/shop.html` | Header/footer links, wishlist. |
| `frontend/public/tracking.html` | Header/footer links. |
| `frontend/vercel.json` | Rewrites for all new clean URLs (wishlist, support, help, etc.). |

## Frontend — new

| File | Purpose |
| --- | --- |
| `frontend/public/about-us.html` | About Aisha Beauty. |
| `frontend/public/become-a-supplier.html` | Supplier application form + status. |
| `frontend/public/contact.html` | Contact form + contact details. |
| `frontend/public/css/pages.css` | Shared styles for the new content/support pages. |
| `frontend/public/customer-service.html` | Customer service hub. |
| `frontend/public/faqs.html` | FAQ accordion. |
| `frontend/public/help-center.html` | Searchable help hub. |
| `frontend/public/js/pages.js` | Shared header/footer, auth state, cart/wishlist counts, forms. |
| `frontend/public/js/wishlist.js` | localStorage wishlist, heart injection, wishlist page rendering. |
| `frontend/public/messages.html` | Customer support conversations + replies. |
| `frontend/public/notifications.html` | Order updates + support reply notifications. |
| `frontend/public/returns-exchanges.html` | Returns and exchanges policy. |
| `frontend/public/sell-on-aisha-beauty.html` | Sell-on-Aisha marketing page. |
| `frontend/public/shipping-info.html` | Shipping options and tracking info. |
| `frontend/public/size-guide.html` | Women/men/kids/shoes size tables. |
| `frontend/public/wishlist.html` | Saved wishlist items with add-to-cart/remove. |

## Backend — modified

| File | What changed |
| --- | --- |
| `backend/models/Order.js` | Added `paymentStatus`, `paymentIntentId`, `paidAt`. |
| `backend/routes/admin.js` | Customer removal endpoint, admin messages/suppliers/notifications APIs. |
| `backend/routes/auth.js` | Register returns phone/address/city/state/zip; login normalizes email; user delete/CRUD. |
| `backend/routes/checkout.js` | COD vs card branches; card returns payment page URL. |
| `backend/server.js` | Mounts `/api/payments`, `/api/settings`, `/api/support`. |

## Backend — new

| File | Purpose |
| --- | --- |
| `backend/models/SupportMessage.js` | Contact/account support messages, status + reply. |
| `backend/models/SupplierApplication.js` | Supplier applications, status + notes. |
| `backend/routes/support.js` | Public contact/supplier forms, customer messages/notifications, supplier status. |
| `backend/routes/payments.js` | Stripe/demo payment config, create-intent, confirm, demo-pay. |
| `backend/routes/settings.js` | Public store settings for the footer. |

---

## Database / behaviour notes

- All orders were cleared from the local database (`Order.deleteMany({})`).
- Admin can remove a user from **Users** and a customer from **Customers**; removal
  deletes the user account (and that customer's orders) from MongoDB.
- New admin sections: **Messages** (reply/delete) and **Suppliers** (approve/reject/delete).
- Card payments run in **demo mode** until real Stripe keys are set in `backend/.env`:
  `STRIPE_SECRET_KEY=sk_...` and `STRIPE_PUBLISHABLE_KEY=pk_...`.
- Header/footer links now point to real pages (no more `/page?page=...` 404s).

## Run locally

```bash
# backend (port 5000)
cd /root/Aisha-stor-backend/backend && node server.js

# frontend (port 8888)
node /tmp/opencode/serve-frontend.js

# MongoDB (port 27017) must also be running
```

## Push

Both repos are on branch `local-dev`. Pushing requires a GitHub token:

```bash
git -C /root/Aisha-stor-frontend push -u origin local-dev
git -C /root/Aisha-stor-backend  push -u origin local-dev
```
