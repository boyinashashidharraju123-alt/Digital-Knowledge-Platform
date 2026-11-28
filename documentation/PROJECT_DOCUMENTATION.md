# Project Documentation
## Digital Knowledge Platform & Content Access Management System (ScholarSphere)

### 1. Problem Statement
Universities and research institutions store digital books, journals, and study resources across disconnected tools. Students and researchers need a single authenticated portal to discover and study materials, while administrators need role-based content control, subscription enforcement, and engagement analytics.

### 2. Microservices Architecture
- **Eureka Server (`8761`)**: Central service discovery registry (`com.klu:eureka-server`).
- **API Gateway (`8080`)**: Spring Cloud Gateway (`lb://`) reactive edge router enforcing CORS and HMAC-SHA256 JWT validation.
- **Auth Service (`8081`)**: Handles registration (`/auth/register`), login (`/auth/login`), token validation (`/auth/validate`), profile (`/auth/me`), and admin user management (`/api/users/**`) using BCrypt and H2 (`./data/auth-db`).
- **Knowledge Service (`8082`)**: Manages digital learning content CRUD (`/api/content/**`), search, category/access filtering, and study metadata (`objectives`, `level`, `duration`, `contentBody`) backed by H2 (`./data/knowledge-db`).
- **Access Service (`8083`)**: Enforces role-based and subscription-based access (`GET /api/access/check/{contentId}`), manages active/non-expired subscriptions (`POST /api/access/subscribe`, `GET /api/access/subscriptions`, `DELETE /api/access/subscriptions/{id}`), and communicates with `knowledge-service` and `usage-service` via **OpenFeign**.
- **Usage Service (`8084`)**: Captures `ACCESS`, `READ_START`, `READ_END`, and `SUBSCRIBE` events (`/api/usage/record`), user reading history (`/api/usage/history`), per-content aggregated statistics (`/api/usage/stats/{contentId}`), and admin telemetry summaries (`/api/usage/summary`, `/api/usage/all`).

### 3. Frontend Application (`frontend/`)
Built with **React 19 + Vite 8**, communicating with `http://localhost:8080` through Vite's `/auth` and `/api` proxy:
- **Authentication (`AuthPage.jsx`)**: Login & Sign Up with inline validation, password visibility toggle, loading states, demo account quick-fill, and persistent JWT session validation on refresh.
- **Student Portal (`StudentPortal.jsx`)**: Catalog search and multi-axis filtering, detailed resource inspection with engagement stats, OpenFeign access verification, interactive Study Reader with live session timer (`READ_START` / `READ_END`), subscription gate unlock flow, subscription management, and reading history.
- **Admin Control Center (`AdminDashboard.jsx`)**: Full Content CRUD (create, edit with prefill, engagement stats modal, confirmed delete), User Directory management (role toggle and safe deletion), and Reports & Telemetry dashboard (action breakdown, top accessed resources, and filterable audit trail).
