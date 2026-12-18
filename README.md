#  GIKGo — Smart Campus Delivery & Micro-Logistics Network

<img width="441" height="917" alt="image" src="https://github.com/user-attachments/assets/64f0420f-dc83-4eb3-9ba4-88ab4d246a24" />



GIKGo is a peer-to-peer, campus-focused delivery and logistics platform designed specifically for environments like GIKI. It enables students to request items from nearby stores and have them delivered by other students within campus.

Unlike traditional delivery systems, GIKGo introduces **intelligent matching, delivery batching, and zone-based optimization**, making it highly efficient for short-distance, high-frequency campus logistics.

---

##  Problem Statement

Campus environments face a unique logistical inefficiency:

- Students frequently need items from distant campus stores
- Walking long distances is time-consuming and inconvenient
- Traditional delivery services are too expensive for short distances
- No platform exists for micro-scale, peer-to-peer delivery within campus

GIKGo addresses these challenges by enabling fast, affordable, and community-driven deliveries.

---

## Objectives

- Minimize delivery time within campus
- Optimize deliverer assignment using proximity and availability
- Enable multiple deliveries per trip (batching)
- Maintain a trust-based ecosystem using ratings and reputation
- Design a scalable and efficient relational database system

---

##  Core Features

###  Customer Module
- Create delivery requests (item, store, notes, location)
- View estimated pricing before placing order
- Track order status in real-time
- Chat with deliverer
- Rate and review deliverer

---

###  Deliverer Module
- Toggle availability (ON/OFF)
- View nearby delivery requests
- Accept or reject orders
- Handle multiple deliveries (batching)
- Navigate to store and delivery location
- Earn per delivery

---

###  Smart Matching System
- Assigns delivery requests based on:
  - Distance
  - Deliverer rating
  - Availability
- Logs all matching attempts for analysis

---

###  Delivery Batching (Key Feature)
- Groups nearby orders into a single batch
- Reduces redundant trips
- Improves delivery efficiency

---

###  Zone-Based Optimization
- Campus divided into zones:
  - Hostels
  - Academic blocks
  - Cafeterias
- Matching and pricing optimized per zone

---

###  Pricing System
- Base delivery fee
- Distance-based pricing
- Zone-based multipliers
- Peak-time adjustments

---

###  Reputation System
- Ratings and feedback after each delivery
- Trust score for deliverers
- Penalty tracking for cancellations/delays

---

###  Communication System
- Real-time chat between customer and deliverer
- Notifications for order updates

---

##  Order Lifecycle

1. Customer creates delivery request  
2. System notifies nearby deliverers  
3. Deliverer accepts the request  
4. Orders may be grouped into a batch  
5. Deliverer picks up items  
6. Deliverer completes delivery  
7. Customer confirms and rates  

---

##  Database Design Overview

###  Core Entities

- **Users** (customers & deliverers)
- **Locations**
- **Zones**
- **DeliveryRequests**
- **Orders**
- **OrderBatches**
- **DelivererAvailability**
- **MatchingLogs**
- **Payments**
- **Ratings**
- **Messages**
- **Notifications**
- **PricingRules**

---

###  Key Relationships

- One user → many delivery requests  
- One deliverer → many orders  
- One batch → many orders  
- One order → one payment  
- One order → many messages  
- Locations belong to zones  

---

##  Technology Stack

- **Frontend:** React  
- **Backend:** Node.js, Express.js  
- **Database:** PostgreSQL  
- **Authentication:** JWT  
- **Maps & Location:** Google Maps API  

---

##  Novelty & Differentiation

GIKGo differs from traditional delivery platforms (e.g., Foodpanda, Careem) in several ways:

- Designed specifically for **closed-campus environments**
- Supports **walking-based delivery system**
- Introduces **delivery batching**
- Uses **zone-based optimization**
- Implements **intelligent matching with logged decisions**

---

##  Development Plan

1. Requirement analysis  
2. ER diagram design  
3. Database schema creation  
4. Backend API development  
5. Matching & batching logic implementation  
6. Frontend integration  
7. Testing and optimization  

---

##  Target Users

- Students living on campus
- Students looking to earn through deliveries
- Campus shops and service providers (future extension)


## Conclusion

GIKGo is a scalable, efficient, and community-driven delivery system tailored for campus environments. It combines strong database design with practical system implementation, making it both academically rigorous and industry-relevant.


---

## Getting Started

### Prerequisites
- Node.js 20.12+ (22 recommended)
- PostgreSQL 14+

### 1. Database
```sql
CREATE DATABASE gikgo_demo;
```
Tables (`users`, `batch`, `orders`, `order_items`, `stores`, `products`, `product_aliases`, `rating`, `deliverer_availability`, `session`) are created automatically on server start and the store/product catalogue is seeded the first time. All migrations are idempotent, so restarting (or upgrading an existing database) is safe.

### 2. Backend
```bash
cd BackEnd
cp .env.example .env      # then fill in JWT_SECRET, SESSION_SECRET, DB_PASSWORD
npm install
npm run dev               # http://localhost:8000  (npm start for production)
```

| Variable | Purpose |
|---|---|
| `JWT_SECRET` / `SESSION_SECRET` | Required in production; in development a random per-process secret is used with a warning |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | PostgreSQL connection |
| `PORT` | API port (default 8000) |
| `CORS_ORIGIN` | Comma-separated allowed origins (default: any) |

### 3. Frontend
```bash
cd FrontEnd
npm install
npm run dev               # http://localhost:5173
```
Set `VITE_API_URL` (e.g. in `FrontEnd/.env`) if the API is not on `http://localhost:8000`.

### 4. Tests
```bash
cd BackEnd
npm test
```
The API tests run the real Express app and models against an in-memory Postgres (`pg-mem`), so no database is needed. They cover auth, the order lifecycle and cancellation guard, concurrent double-claim (exactly one winner), zone batching (`GROUP_A/B/C`), batch accept/start/complete, ratings (duplicate/invalid rejection, average + trust score) and deliverer availability, plus the order parser.

### 5. End-to-end demo
1. Open two browsers (or one normal + one private window) and sign up two users, **A** (customer) and **B** (deliverer).
2. **A**: pick a store, enter items (e.g. `2 coke`), choose a hostel/room, and place the order. A sees the *searching* screen.
3. **B**: *Deliver Mode* → toggle **Online**, pick the store, open the order in the feed and accept it. A is moved to the *assigned* screen immediately (Socket.IO, with 5 s polling as fallback) and can see B's phone number.
4. **B**: *Picked up* → *Delivered*. A is taken to the delivered screen and can rate B (1-5).
5. Batching: have two different users order to hostels in the same zone (e.g. `H1` and `H10`, both `GROUP_A`). They appear to deliverers as one **batch** in the feed; open it to accept, start, and complete each stop in route order.

### API overview
All routes except `/user/login` and `/user/signup` need `Authorization: Bearer <jwt>`.

| Area | Endpoints |
|---|---|
| Users | `POST /user/signup`, `POST /user/login`, `GET /user/me` |
| Orders | `POST /order/create`, `POST /order/estimate`, `GET /order/browse?location=`, `GET /order/:id`, `POST /order/cancel/:id`, `POST /order/:id/assign-deliverer` (409 if already claimed), `PUT /order/:id/status`, `GET /order/:id/deliverer`, `GET /order/open/:userId`, `GET /order/open/deliveries/:userId` |
| Batches | `GET /batches/available`, `GET /batches/mine`, `GET /batches/:id`, `POST /batches/:id/accept` \| `/start`, `POST /batches/orders/:orderId/complete` |
| Deliverers | `GET/PUT /deliverer/availability`, `GET /deliverer/available`, plus `/deliverer/feed`, `/deliverer/claim/:id` |
| Ratings | `POST /rate/add` |
| Realtime | Socket.IO events `order:created`, `order:claimed`, `order:statusUpdated`, `batch:updated` (auth via `auth.token`) |

Order lifecycle: `open → claimed → picked_up → delivered`; a customer can cancel only while `open`.
