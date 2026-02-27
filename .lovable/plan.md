

# אנדרגראונד — Multi-Tenant Cannabis E-Commerce Platform

## Concept

A multi-tenant marketplace platform called **"אנדרגראונד"** (Underground). The platform hosts multiple independent stores, each functioning like an Instagram profile with its own customizable theme, product catalog, and order management. **"הקונגרס"** is the first store on the platform, serving as a template for all future stores.

---

## Platform vs Store Architecture

```text
+-----------------------------------------------+
|          אנדרגראונד (Platform)                  |
|  Dark theme + Twitter blue accents             |
|                                                |
|  /explore  - Discover stores                   |
|  /search   - Search products across stores     |
|  /login    - Platform-wide auth                |
|                                                |
|  +------------------+  +------------------+    |
|  | /store/congress   |  | /store/other     |   |
|  | הקונגרס           |  | Another Store    |   |
|  | Black + Gold      |  | Custom theme     |   |
|  | Own products      |  | Own products     |   |
|  | Own orders        |  | Own orders       |   |
|  | Own admin panel   |  | Own admin panel   |   |
|  +------------------+  +------------------+    |
+-----------------------------------------------+
```

---

## Phase 1: Platform Foundation

### Design System
- **Platform theme**: Deep dark background (#0D1117 GitHub-dark style), Twitter/X blue (#1D9BF0) for buttons and accents, white/gray text
- **RTL Hebrew-first** layout throughout
- Each store can override: primary color, accent color, background, and logo

### Routes Structure
- `/` — Platform landing / explore page
- `/login`, `/register` — Platform-wide authentication
- `/store/:slug` — Store profile page (Instagram-style)
- `/store/:slug/product/:id` — Product detail
- `/store/:slug/cart` — Store cart
- `/store/:slug/checkout` — Checkout (COD)
- `/store/:slug/orders` — Customer order history
- `/store/:slug/track/:orderId` — Order tracking
- `/store/:slug/admin` — Store admin panel (Shopify-style)
- `/platform-admin` — Platform super-admin (optional, for managing stores)

### Authentication (Supabase Auth)
- Single platform-wide user accounts (username + password)
- Users can shop from any store
- Store owners are users with an "admin" role scoped to their store

---

## Phase 2: Database Schema (Lovable Cloud / Supabase)

### Core Tables

**stores** — Each tenant store
- id, slug (unique URL path), name, bio, logo_url, cover_url
- theme_config (JSON: primary_color, accent_color, background_color, font)
- contact_phone, delivery_zones, min_order, delivery_fee
- is_active, created_at

**profiles** — User profiles (linked to auth.users)
- id (FK to auth.users), display_name, phone, avatar_url

**user_roles** — Role management (separate table per security requirements)
- user_id (FK to auth.users), role (app_role enum: admin, moderator, user)
- store_id (FK to stores, nullable — null means platform-level role)
- Unique constraint on (user_id, role, store_id)

**categories** — Per-store categories
- id, store_id (FK), name, name_en, image_url, sort_order, is_active

**products** — Per-store products
- id, store_id (FK), category_id (FK), name, name_en
- description, strain_type (indica/sativa/hybrid enum)
- images (JSON array), is_active, created_at

**price_tiers** — Quantity-based pricing per product
- id, product_id (FK), min_quantity, max_quantity, price_per_unit, label

**orders** — Per-store orders
- id, store_id (FK), customer_id (FK to auth.users)
- status enum (received, preparing, en_route, delivered, cancelled)
- total, delivery_address, contact_phone, notes, created_at

**order_items** — Line items
- id, order_id (FK), product_id (FK), quantity, unit_price, tier_label

**store_content** — Posts, stories, promotions (Instagram-style)
- id, store_id (FK), type enum (post, story, highlight, reel)
- title, media_urls (JSON), caption, expires_at, is_active, created_at

### RLS Policies
- Products/categories: Public read for active stores, write restricted to store admins via `has_role()` function scoped to store_id
- Orders: Customers see own orders, store admins see their store's orders
- Stores: Public read, admin write
- user_roles: Only readable via security definer function

### Storage Buckets
- `store-assets` — Logos, covers, category images
- `product-images` — Product photos
- `content-media` — Posts, stories, reels media

---

## Phase 3: Platform UI

### Landing / Explore Page (`/`)
- Hero section with "אנדרגראונד" branding
- Featured stores grid
- Search bar to find stores or products
- Dark underground aesthetic with Twitter blue CTAs

### Store Profile Page (`/store/:slug`) — Instagram Clone
- **Header**: Store logo, name, product count, follower-like stats, bio
- **Action bar**: "הזמן עכשיו" button, share store, contact
- **Story highlights**: Scrollable category circles
- **Tab bar**: Grid (products) | Reels (promotions) | Info
- **Product grid**: 3-column image grid
- **Theme**: Applies the store's custom theme_config (הקונגרס = black + gold)

### Product Detail (Instagram Post Style)
- Swipeable image gallery
- Strain type badge
- Price tier table (quantity-based pricing)
- Add to cart
- Related products

### Cart & Checkout
- Slide-up cart drawer scoped to current store
- Cash on delivery only
- Address + phone + notes form
- Order confirmation

### Order Tracking (`/store/:slug/track/:id`)
- Visual status pipeline: התקבלה -> בהכנה -> בדרך -> נמסר
- Order details and delivery info

---

## Phase 4: Store Admin Panel (`/store/:slug/admin`)

Shopify-style dashboard accessible to store admins only.

### Dashboard
- Today's orders, revenue summary, pending orders count
- Sales charts (using recharts)

### Product Management (CRUD)
- Instagram-style upload flow for adding products
- Category assignment, strain type, multi-image upload
- Price tier configuration (add/remove quantity brackets)

### Category Management
- Create, edit, reorder, delete categories
- Category highlight images

### Order Management
- Order list with status filters
- Update order status (customer sees real-time tracking)
- Order details view

### Content Management
- Create posts, stories, highlights (Instagram-style upload)
- Manage promotional content / reels

### Store Settings
- Edit store name, bio, logo, cover
- **Theme customization**: Pick primary color, accent color, background
- Delivery zones, fees, minimum order
- Manage store admin team (invite other admins)

---

## Phase 5: "הקונגרס" as First Store

- Pre-seed the database with "הקונגרס" store (slug: `congress`)
- Black + gold theme configuration
- All categories from the provided menu loaded via CRUD (admin panel)
- Products added through the admin panel's Instagram-style upload
- The uploaded logo images used as store branding

---

## Phase 6: Implementation Order

1. **Platform shell**: Dark theme, routing, RTL, landing page with "אנדרגראונד" branding
2. **Backend setup**: Lovable Cloud — database schema, auth, storage buckets, RLS
3. **Auth flow**: Register/login pages, profile creation
4. **Store profile page**: Instagram-style layout with dynamic theme from store config
5. **Product catalog**: Categories, products grid, product detail with price tiers
6. **Cart & checkout**: Cart drawer, COD checkout, order creation
7. **Order tracking**: Status pipeline page, order history
8. **Admin panel**: Dashboard, product CRUD, category CRUD, order management, content management, store settings with theme picker
9. **Seed הקונגרס**: Create the store entry with black+gold theme, ready for admin to add products

---

## Technical Notes

- **Multi-tenancy**: All data is scoped by `store_id`. RLS policies enforce store-level isolation.
- **Theming**: CSS custom properties dynamically set from `stores.theme_config` when visiting a store route. Platform defaults to dark + Twitter blue.
- **Roles**: Stored in separate `user_roles` table with `store_id` scope. `has_role()` security definer function prevents RLS recursion.
- **No Shopify**: Fully custom-built admin panel within the app.
- **No credit cards**: Cash on delivery only — no payment integration needed.
- **Mobile-first**: Instagram-like responsive design optimized for mobile viewports.

