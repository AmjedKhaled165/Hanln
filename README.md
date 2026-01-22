# Hala (حالاً) Delivery Application

خدمة توصيل سريع - مدينة أسيوط الجديدة

## Project Structure

```
halan/
├── backend/              # Node.js/Express API (Port 3000)
│   ├── src/
│   │   ├── config/       # Database & app config
│   │   ├── controllers/  # Request handlers
│   │   ├── middleware/   # Auth, validation
│   │   ├── routes/       # API endpoints
│   │   ├── services/     # Business logic
│   │   └── server.js     # Entry point
│   └── package.json
├── mobile/               # React Native/Expo App (Port 8081)
│   └── tracking-app/
│       ├── app/          # App screens (Expo Router)
│       │   ├── (auth)/   # Login screen
│       │   ├── (courier)/ # Courier pages
│       │   ├── (manager)/ # Manager/Supervisor pages
│       │   └── (owner)/  # Owner pages
│       ├── components/   # Shared components
│       ├── contexts/     # Auth context
│       └── utils/        # API utilities
└── README.md
```

## Quick Start

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npm run dev
```

### Mobile Setup (React Native/Expo)

```bash
cd mobile/tracking-app
npm install
npx expo start --web
```

### Run Both Together

```bash
# Use the START.bat file in root directory
./START.bat
```

## Database Configuration

- **Database:** PostgreSQL 18
- **Database Name:** halan
- **User:** hala_user
- **Password:** hala123

## User Roles & Test Accounts

| Role | Arabic | Username | Password | Permissions |
|------|--------|----------|----------|-------------|
| Owner | المالك | owner_boss | Owner#Hala2026 | Full system access, analytics, manage all |
| Manager | المشرف | hatem_admin | Hatem!Admin789 | Create/assign orders, manage couriers |
| Courier | السائق | omar_01 | Omar@Ride2026 | View assigned orders, update status |
| Courier | السائق | hamza_03 | Hamza@Ride2026 | View assigned orders, update status |

## API Endpoints

### Authentication
- **POST** `/api/auth/login` - Login (returns JWT token)

### Orders
- **GET** `/api/orders` - List orders (filtered by role)
- **POST** `/api/orders` - Create new order
- **GET** `/api/orders/:id` - Get order details
- **PATCH** `/api/orders/:id/status` - Update order status
- **POST** `/api/orders/:id/assign` - Assign courier to order

### Order Status Flow
```
pending → assigned → picked_up → delivered
    ↓         ↓          ↓
cancelled  cancelled  cancelled
```

### Analytics (Owner/Manager)
- **GET** `/api/analytics/dashboard` - Dashboard statistics

### Tracking
- **POST** `/api/tracking/location` - Update courier location

## Features

- ✅ Arabic RTL interface
- ✅ Role-based authentication (JWT)
- ✅ Real-time tracking (Socket.io)
- ✅ Real-time order updates (prices, status, delivery)
- ✅ PDF invoice generation
- ✅ WhatsApp sharing
- ✅ Analytics dashboard
- ✅ Remember Me login feature
- ✅ Order cancellation from Manager/Owner pages
- ✅ Invoice calculation with delivery fees
- ✅ Courier can set item prices and complete orders
- ✅ Clean tab navigation (removed unused pages)

## Recent Updates (January 2026)

### Real-time Order Updates
- Manager/Owner now receive live updates when courier:
  - Updates item prices
  - Completes/delivers an order
  - Location updates
- Socket.io events: `order-prices-updated`, `order-completed`, `new-order`
- Files: `backend/src/controllers/orders.controller.js`, `app/(manager)/orders/index.tsx`, `app/(owner)/orders/index.tsx`

### Courier Order Management
- Courier can now edit prices for orders with status: `pending`, `assigned`, `picked_up`
- Fixed "Complete Order" button visibility for all assigned orders
- Added proper status badges: جديد, مُسند إليك, تم الاستلام, تم التسليم
- Fixed API error "inconsistent types" with proper parseInt/parseFloat
- Files: `app/(driver)/orders/index.tsx`

### Removed Cancelled Orders from Courier List
- Cancelled orders no longer appear in courier's order list
- Real-time notification when order is cancelled
- File: `backend/src/controllers/orders.controller.js`

### Socket URL Update
- Updated all Socket.io URLs to use Cloudflare tunnel
- Files: `utils/api.ts`, `utils/locationService.ts`, `app/(manager)/driver/[id].tsx`, `app/(owner)/driver/[id].tsx`

### UI Cleanup
- Removed unused "Explore" page from courier tabs
- Hidden stats, map_demo, order/[id] from tab bar
- File: `app/(driver)/_layout.tsx`

### Dashboard Statistics Fix
- Fixed analytics API returning couriers counts as strings instead of integers
- Improved frontend data parsing with `parseInt`/`parseFloat`
- Files: `backend/src/controllers/analytics.controller.js`, `app/(owner)/index.tsx`

### Order Cancel Functionality
- Fixed cancel order not working from Manager/Owner pages
- Merged duplicate Cancel and Delete buttons into single Cancel button
- Added proper error handling and user feedback
- Files: `app/(manager)/orders/index.tsx`, `app/(owner)/orders/index.tsx`

### Login Remember Me
- Added "تذكرني" (Remember Me) checkbox on login
- Persists login credentials securely using AsyncStorage
- File: `app/(auth)/login.tsx`

### Invoice Calculations
- Fixed invoice total calculations with delivery fees
- Proper number formatting for Arabic locale
