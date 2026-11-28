# PS029: Digital Knowledge Platform & Content Access Management System

## Project Overview

**ScholarSphere Digital** — A microservices-based online publishing and access-control platform for digital books, academic journals, and research documents. The system provides subscription-based access to users with JWT-authenticated endpoints, granular digital rights enforcement, and usage/engagement tracking.

---

## Architecture

```
Client (Postman / Browser)
         |
         v
   [ API Gateway :8080 ]   <-- Single entry point, JWT validation, routing
         |
         +---> [ Auth Service      :8081 ]   Register / Login / JWT issue
         |
         +---> [ Content Service   :8082 ]   Digital resource CRUD
         |
         +---> [ Access Service    :8083 ]   Permission / subscription control
         |                  |
         |                  +----> Content Service (Feign: get content metadata)
         |                  +----> Usage Service   (Feign: record access event)
         |
         +---> [ Usage Service     :8084 ]   Reading history & engagement metrics

[ Eureka Server :8761 ]  <-- All services register and discover here
```

---

## Technologies Used

| Technology | Version | Purpose |
|---|---|---|
| Java | 17 | All microservices |
| Spring Boot | 3.4.10 | Framework |
| Spring Cloud | 2024.0.2 | Cloud ecosystem |
| Spring Cloud Gateway | 2024.0.2 | API Gateway (reactive) |
| Spring Cloud Netflix Eureka | 2024.0.2 | Service discovery |
| Spring Security | 6.x | Authentication & authorization |
| Spring OAuth2 Resource Server | 6.x | JWT validation |
| JJWT | 0.12.6 | JWT generation & parsing |
| Spring Data JPA | 3.x | Database access |
| H2 Database | embedded | Persistence (file-based) |
| OpenFeign | 2024.0.2 | Inter-service REST calls |
| Spring Boot Test + MockMvc | 3.x | Unit & integration testing |

---

## Microservices

| Service | Port | Description |
|---|---:|---|
| eureka-server | 8761 | Service registry |
| api-gateway | 8080 | Client-facing gateway, JWT enforcement |
| auth-service | 8081 | Registration, login, JWT generation |
| knowledge-service | 8082 | Content/resource CRUD (Content Service) |
| access-service | 8083 | Access control & subscriptions |
| usage-service | 8084 | Usage tracking & reading history |

---

## Database

All services use **H2 embedded file database** (no MySQL install needed):

| Service | DB File |
|---|---|
| auth-service | `./data/auth-db` |
| knowledge-service | `./data/knowledge-db` |
| access-service | `./data/access-db` |
| usage-service | `./data/usage-db` |

H2 Console URLs (when running):
- Auth: http://localhost:8081/h2-console
- Content: http://localhost:8082/h2-console
- Access: http://localhost:8083/h2-console
- Usage: http://localhost:8084/h2-console

---

## Authentication Flow

```
1. Client POST /auth/register  --> Creates user account (BCrypt hashed password)
2. Client POST /auth/login     --> Returns JWT token (1 hour expiry)
3. Client sends: Authorization: Bearer <token>  on all protected API calls
4. API Gateway validates JWT before routing
5. Downstream services also validate JWT and extract username/role
```

### JWT Details
- Algorithm: HMAC-SHA256
- Claims: `sub` (username), `role` (ADMIN or STUDENT), `iat`, `exp`
- Expiry: 1 hour
- Secret: Shared across all services via `jwt.secret` property

---

## Inter-Service Communication

```
Access Service  -->  Content Service  (OpenFeign: GET /api/content/internal/{id})
Access Service  -->  Usage Service    (OpenFeign: POST /api/usage/record)
```

Both use Eureka load-balanced routing (`lb://service-name`).

---

## API Endpoints

### Auth Service (via Gateway: :8080/auth)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /auth/register | None | Register new user |
| POST | /auth/login | None | Login, get JWT |
| GET | /auth/validate?token=xxx | None | Validate JWT |
| GET | /auth/info | None | Service info |

### Content Service (via Gateway: :8080/api/content)

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| GET | /api/content | JWT | STUDENT+ | List all content |
| GET | /api/content/{id} | JWT | STUDENT+ | Get content by ID |
| GET | /api/content/category/{cat} | JWT | STUDENT+ | Filter by category |
| GET | /api/content/access/{level} | JWT | STUDENT+ | Filter by access level |
| POST | /api/content | JWT | ADMIN | Create content |
| PUT | /api/content/{id} | JWT | ADMIN | Update content |
| DELETE | /api/content/{id} | JWT | ADMIN | Delete content |
| GET | /api/content/me | JWT | Any | Current user info |

### Access Service (via Gateway: :8080/api/access)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | /api/access/check/{contentId} | JWT | Check access + record usage |
| POST | /api/access/subscribe | JWT | Subscribe to content/category |
| GET | /api/access/subscriptions | JWT | List my subscriptions |
| DELETE | /api/access/subscriptions/{id} | JWT | Cancel subscription |

### Usage Service (via Gateway: :8080/api/usage)

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | /api/usage/record | None/JWT | Any | Record usage event |
| GET | /api/usage/history | JWT | Any | My reading history |
| GET | /api/usage/history/{user} | JWT | ADMIN | Any user's history |
| GET | /api/usage/stats/{contentId} | JWT | Any | Content engagement stats |
| GET | /api/usage/all | JWT | ADMIN | All usage records |

---

## Startup Order

**IMPORTANT: Start in this exact order:**

```
1. eureka-server    (8761) - Must start first
2. auth-service     (8081)
3. knowledge-service (8082)
4. access-service   (8083)
5. usage-service    (8084)
6. api-gateway      (8080) - Start last
```

Wait ~15 seconds between each service for Eureka registration.

---

## How to Import and Run in STS

1. Open Spring Tool Suite (STS)
2. **File → Import → Existing Maven Projects**
3. Browse to: `DigitalKnowledgePlatform_STS_Project/DigitalKnowledgePlatform_STS`
4. Select all 6 projects and click Finish
5. Right-click each project → **Run As → Spring Boot App**
6. Start in the order listed above

---

## How to Run with Command Line (requires Maven on PATH)

```bash
# Terminal 1: Eureka Server
cd eureka-server && mvn spring-boot:run

# Terminal 2: Auth Service  
cd auth-service && mvn spring-boot:run

# Terminal 3: Content Service
cd knowledge-service && mvn spring-boot:run

# Terminal 4: Access Service
cd access-service && mvn spring-boot:run

# Terminal 5: Usage Service
cd usage-service && mvn spring-boot:run

# Terminal 6: API Gateway
cd api-gateway && mvn spring-boot:run
```

---

## Running Tests

```bash
# Auth Service
cd auth-service && mvn test

# Content Service
cd knowledge-service && mvn test

# Access Service
cd access-service && mvn test

# Usage Service
cd usage-service && mvn test
```

---

## Demo Users (Auto-seeded)

| Username | Password | Role |
|---|---|---|
| admin | admin123 | ADMIN |
| student | student123 | STUDENT |
| researcher | research123 | STUDENT |

---

## Sample API Requests

### 1. Register a New User
```
POST http://localhost:8080/auth/register
Content-Type: application/json

{
  "username": "newstudent",
  "email": "newstudent@scholarsphere.com",
  "password": "mypassword",
  "role": "STUDENT"
}
```
**Expected**: 201 Created

### 2. Login
```
POST http://localhost:8080/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```
**Expected**: 200 OK with `{ "token": "eyJ...", "username": "admin", "role": "ADMIN" }`

### 3. Get All Content (with token)
```
GET http://localhost:8080/api/content
Authorization: Bearer <token>
```
**Expected**: 200 OK with array of 5 content items

### 4. Create Content (admin only)
```
POST http://localhost:8080/api/content
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "title": "Machine Learning Fundamentals",
  "category": "BOOK",
  "description": "Introduction to supervised and unsupervised learning.",
  "publisher": "MIT Press",
  "publicationYear": 2024,
  "accessLevel": "STUDENT",
  "subscriptionRequired": false
}
```
**Expected**: 201 Created

### 5. Check Content Access
```
GET http://localhost:8080/api/access/check/1
Authorization: Bearer <student-token>
```
**Expected**: 200 OK with `{ "access": "GRANTED", "username": "student", "content": {...} }`

### 6. Subscribe to a Category
```
POST http://localhost:8080/api/access/subscribe
Authorization: Bearer <student-token>
Content-Type: application/json

{
  "resourceIdentifier": "JOURNAL",
  "resourceType": "CATEGORY",
  "expiryDate": "2027-12-31"
}
```
**Expected**: 201 Created

### 7. Record Reading Activity
```
POST http://localhost:8080/api/usage/record
Authorization: Bearer <student-token>
Content-Type: application/json

{
  "username": "student",
  "contentId": 1,
  "action": "READ_START"
}
```
**Expected**: 201 Created

### 8. Get My Reading History
```
GET http://localhost:8080/api/usage/history
Authorization: Bearer <student-token>
```
**Expected**: 200 OK with array of usage events

### 9. Unauthorized Access (no token)
```
GET http://localhost:8080/api/content
```
**Expected**: 401 Unauthorized

### 10. Student trying to create content (forbidden)
```
POST http://localhost:8080/api/content
Authorization: Bearer <student-token>
Content-Type: application/json

{ "title": "Test", "category": "BOOK" }
```
**Expected**: 403 Forbidden

---

## Eureka Dashboard

Open http://localhost:8761 after all services start.

You should see these 5 services registered:
- AUTH-SERVICE
- KNOWLEDGE-SERVICE  
- ACCESS-SERVICE
- USAGE-SERVICE
- API-GATEWAY

---

## Configuration Files

| Service | Port | jwt.secret |
|---|---|---|
| auth-service | 8081 | ✅ In application.properties |
| knowledge-service | 8082 | ✅ In application.properties |
| access-service | 8083 | ✅ In application.properties |
| usage-service | 8084 | ✅ In application.properties |
| api-gateway | 8080 | ✅ In application.properties |

> **Note**: For production, move `jwt.secret` to environment variables.

---

## Project Requirements Checklist

| Requirement | Status |
|---|---|
| JWT Authentication (login, register, validate) | ✅ |
| Secure password hashing (BCrypt) | ✅ |
| User entity with database persistence | ✅ |
| Content Service CRUD | ✅ |
| Content entity (title, author, category, publisher, year, access, subscription) | ✅ |
| Access Service permission control | ✅ |
| Subscription management | ✅ |
| Usage tracking & reading history | ✅ |
| Usage engagement stats | ✅ |
| Inter-service communication: Access→Content | ✅ OpenFeign |
| Inter-service communication: Access→Usage | ✅ OpenFeign |
| Eureka Server (service registry) | ✅ |
| All services register with Eureka | ✅ |
| API Gateway (single entry point) | ✅ |
| Gateway JWT enforcement | ✅ |
| Load-balanced routing (lb://) | ✅ |
| Role-based authorization (ADMIN/STUDENT) | ✅ |
| Unit tests | ✅ JwtServiceTest, etc. |
| Integration tests | ✅ All controllers tested |
| Unauthorized access rejection | ✅ |
| Authorized content access flow | ✅ |
