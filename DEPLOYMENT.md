# Deployment Guide — Digital Knowledge Platform

This guide explains how to deploy the **Digital Knowledge Platform & Content Access Management System** to **Render** (Backend microservices) and **Vercel** (React Frontend).

---

## Architecture Overview

```
                      +-------------------+
                      |   Vercel (React)  |
                      +---------+---------+
                                |
                     (HTTPS REST Requests)
                                |
                                v
                      +---------+---------+
                      |   Render (Gateway)| (Port 8080)
                      +---------+---------+
                                |
                    (Eureka Service Discovery)
                                |
      +----------------+--------+--------+----------------+
      |                |                 |                |
      v                v                 v                v
+-----+------+   +-----+------+    +-----+------+   +-----+------+
|Auth Service|   | Knowledge  |    |   Access   |   |   Usage    |
| (Port 8081)|   | (Port 8082)|    | (Port 8083)|   | (Port 8084)|
+------------+   +------------+    +------------+   +------------+
```

---

## 1. Environment Variables Reference

### Backend Services

| Service | Variable Name | Default (Local) | Cloud (Render) Value Example | Description |
|:---|:---|:---|:---|:---|
| **All Services** | `PORT` | Auto (8761, 8080, etc.) | Set automatically by Render | Server listening port |
| **Eureka Server** | `PORT` | `8761` | Render assigned port | Discovery registry port |
| **API Gateway** | `EUREKA_SERVER_URL` | `http://localhost:8761/eureka/` | `https://<eureka-service-name>.onrender.com/eureka/` | URL of the Eureka server |
| **API Gateway** | `JWT_SECRET` | Demo default | A secure random 256-bit secret string | Secret key for JWT verification |
| **Auth Service** | `EUREKA_SERVER_URL` | `http://localhost:8761/eureka/` | `https://<eureka-service-name>.onrender.com/eureka/` | URL of the Eureka server |
| **Auth Service** | `JWT_SECRET` | Demo default | Must match API Gateway & downstream services | Secret key for JWT token signing |
| **Knowledge Service**| `EUREKA_SERVER_URL` | `http://localhost:8761/eureka/` | `https://<eureka-service-name>.onrender.com/eureka/` | URL of the Eureka server |
| **Knowledge Service**| `JWT_SECRET` | Demo default | Must match `JWT_SECRET` across all services | Secret key for JWT verification |
| **Access Service** | `EUREKA_SERVER_URL` | `http://localhost:8761/eureka/` | `https://<eureka-service-name>.onrender.com/eureka/` | URL of the Eureka server |
| **Access Service** | `JWT_SECRET` | Demo default | Must match `JWT_SECRET` across all services | Secret key for JWT verification |
| **Usage Service** | `EUREKA_SERVER_URL` | `http://localhost:8761/eureka/` | `https://<eureka-service-name>.onrender.com/eureka/` | URL of the Eureka server |
| **Usage Service** | `JWT_SECRET` | Demo default | Must match `JWT_SECRET` across all services | Secret key for JWT verification |

### Frontend (Vercel)

| Variable Name | Default (Local) | Cloud (Vercel) Value Example | Description |
|:---|:---|:---|:---|
| `VITE_API_URL` | *Empty* (uses Vite proxy) | `https://<api-gateway-service-name>.onrender.com` | Base URL of the deployed API Gateway |

---

## 2. Backend Deployment Order on Render

Deploy the services in the following order:

### Step 1: Deploy `eureka-server` (Web Service)
1. In the [Render Dashboard](https://dashboard.render.com), click **New +** -> **Web Service**.
2. Connect your GitHub repository: `https://github.com/boyinashashidharraju123-alt/Digital-Knowledge-Platform`.
3. Configure the service:
   - **Name:** `dkp-eureka-server`
   - **Language / Runtime:** `Docker`
   - **Dockerfile Path:** `backend/eureka-server/Dockerfile`
   - **Context Directory:** `backend`
4. Deploy the service and copy the public URL (e.g. `https://dkp-eureka-server.onrender.com`).
   *Your Eureka registry URL is:* `https://dkp-eureka-server.onrender.com/eureka/`

### Step 2: Deploy Downstream Microservices (`auth`, `knowledge`, `access`, `usage`)
For each service, click **New +** -> **Web Service**, connect the repository, and set:

#### A. Auth Service
- **Name:** `dkp-auth-service`
- **Runtime:** `Docker`
- **Dockerfile Path:** `backend/auth-service/Dockerfile`
- **Context Directory:** `backend`
- **Environment Variables:**
  - `EUREKA_SERVER_URL`: `https://dkp-eureka-server.onrender.com/eureka/`
  - `JWT_SECRET`: `<YOUR_STRONG_SECRET_KEY>`

#### B. Knowledge Service
- **Name:** `dkp-knowledge-service`
- **Runtime:** `Docker`
- **Dockerfile Path:** `backend/knowledge-service/Dockerfile`
- **Context Directory:** `backend`
- **Environment Variables:**
  - `EUREKA_SERVER_URL`: `https://dkp-eureka-server.onrender.com/eureka/`
  - `JWT_SECRET`: `<YOUR_STRONG_SECRET_KEY>`

#### C. Access Service
- **Name:** `dkp-access-service`
- **Runtime:** `Docker`
- **Dockerfile Path:** `backend/access-service/Dockerfile`
- **Context Directory:** `backend`
- **Environment Variables:**
  - `EUREKA_SERVER_URL`: `https://dkp-eureka-server.onrender.com/eureka/`
  - `JWT_SECRET`: `<YOUR_STRONG_SECRET_KEY>`

#### D. Usage Service
- **Name:** `dkp-usage-service`
- **Runtime:** `Docker`
- **Dockerfile Path:** `backend/usage-service/Dockerfile`
- **Context Directory:** `backend`
- **Environment Variables:**
  - `EUREKA_SERVER_URL`: `https://dkp-eureka-server.onrender.com/eureka/`
  - `JWT_SECRET`: `<YOUR_STRONG_SECRET_KEY>`

### Step 3: Deploy `api-gateway`
- **Name:** `dkp-api-gateway`
- **Runtime:** `Docker`
- **Dockerfile Path:** `backend/api-gateway/Dockerfile`
- **Context Directory:** `backend`
- **Environment Variables:**
  - `EUREKA_SERVER_URL`: `https://dkp-eureka-server.onrender.com/eureka/`
  - `JWT_SECRET`: `<YOUR_STRONG_SECRET_KEY>`
- Copy the public Gateway URL (e.g. `https://dkp-api-gateway.onrender.com`).

---

## 3. Frontend Deployment Instructions on Vercel

1. In [Vercel](https://vercel.com), click **Add New...** -> **Project**.
2. Select your GitHub repository: `Digital-Knowledge-Platform`.
3. In project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Click **Edit** and choose `frontend`.
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Expand **Environment Variables**:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://dkp-api-gateway.onrender.com` (Your deployed Render API Gateway URL, without trailing slash).
5. Click **Deploy**.
6. Vercel will build and publish your frontend with single-page app (SPA) rewrites pre-configured via `frontend/vercel.json`.

---

## 4. Local Development Verification

Your local workflow remains completely unchanged:
- When running locally, environment variables fall back to their local defaults (`8761`, `8080`, `localhost`, etc.).
- When starting frontend with `npm run dev`, if `VITE_API_URL` is unset, Vite proxies `/auth` and `/api` to `http://localhost:8080`.
