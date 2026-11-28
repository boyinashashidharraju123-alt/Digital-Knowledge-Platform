# ScholarSphere — Digital Knowledge Platform & Content Access Management System

A full-stack microservices platform built with **Java 17 / Spring Boot 3.4.10 / Spring Cloud 2024.0.2** on the backend and **React 19 / Vite 8** on the frontend.

## Workspace Structure

```
Digital-Knowledge-Platform/
├── backend/
│   ├── eureka-server/       # Port 8761 - Service Registry
│   ├── auth-service/        # Port 8081 - Auth, JWT issuance & User management
│   ├── knowledge-service/   # Port 8082 - Digital Content CRUD & Catalog
│   ├── access-service/      # Port 8083 - Access policy & Subscriptions (OpenFeign)
│   ├── usage-service/       # Port 8084 - Reading history & Engagement analytics
│   ├── api-gateway/         # Port 8080 - Reactive API Gateway & JWT verification
│   ├── data/                # Embedded H2 database files (persisted)
│   ├── launch-all.ps1       # Start all 6 backend services with health checks
│   ├── stop-all.ps1         # Stop all 6 backend services
│   └── mvn.cmd              # Maven CLI wrapper using STS embedded Maven runtime
├── frontend/                # React 19 + Vite 8 web application (Port 5173)
├── documentation/           # Project documentation & article draft
├── package.json             # Root frontend runner scripts
└── test-e2e.ps1             # End-to-end API verification script
```

## Quick Start

### 1. Start the Backend Microservices
```powershell
# Build & test all 6 services (optional if JARs already built)
cd backend
.\mvn.cmd package

# Launch Eureka, Auth, Knowledge, Access, Usage, and API Gateway
powershell -ExecutionPolicy Bypass -File .\launch-all.ps1
```

### 2. Start the Frontend
In a separate terminal from the project root:
```powershell
npm run dev
```
Open **http://localhost:5173** in your browser. Vite proxies `/auth` and `/api` requests to the API Gateway at `http://localhost:8080`.

### 3. Verify End-to-End APIs
```powershell
powershell -ExecutionPolicy Bypass -File .\test-e2e.ps1
```

### 4. Stop Backend Services
```powershell
powershell -ExecutionPolicy Bypass -File .\backend\stop-all.ps1
```

## Demo Accounts (Auto-Seeded in H2 `auth-db`)
| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | `ADMIN` |
| `student` | `student123` | `STUDENT` |
| `researcher` | `research123` | `STUDENT` |

## Importing into Spring Tool Suite (STS)
1. Extract the project archive (preserving `backend/` and `frontend/`).
2. In STS: **File → Import → Maven → Existing Maven Projects**.
3. Browse to `backend/` (select `pom.xml` and all 6 module projects: `eureka-server`, `auth-service`, `knowledge-service`, `access-service`, `usage-service`, `api-gateway`).
4. Run `EurekaServerApplication` (`8761`) first, then `AuthServiceApplication` (`8081`), `KnowledgeServiceApplication` (`8082`), `AccessServiceApplication` (`8083`), `UsageServiceApplication` (`8084`), and `ApiGatewayApplication` (`8080`), or run `backend\launch-all.ps1`.

