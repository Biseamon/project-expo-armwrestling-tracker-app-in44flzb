# Armwrestling Tracker API - .NET 8 Backend

## Overview

A high-performance .NET 8 Web API backend for the Armwrestling Tracker mobile app, featuring:

- **EF Core + PostgreSQL** for data persistence
- **JWT Authentication** (Supabase integration)
- **API Key Validation** and request throttling
- **Rate Limiting** with AspNetCoreRateLimit
- **OpenSearch Logging** for requests and errors
- **Premium Access Control** (is_premium enforcement)
- **Swagger Documentation**
- **Docker Support** for containerized deployment
- **CORS Enabled** for cross-origin requests
- **Async Controllers** for high concurrency
- **Connection Pooling** for optimal database performance

## Tech Stack

- .NET 8
- Entity Framework Core 8.0
- PostgreSQL (via Npgsql)
- OpenSearch (NEST client)
- AspNetCoreRateLimit
- JWT Bearer Authentication
- Swagger/OpenAPI

## Getting Started

### Prerequisites

- .NET 8 SDK
- PostgreSQL 16+
- OpenSearch 2.11+ (optional, for logging)
- Docker (optional, for containerized deployment)

### Local Development

1. **Clone and navigate to backend folder:**
   ```bash
   cd backend/ArmwrestlingTrackerApi
   ```

2. **Update `appsettings.json` with your configuration:**
   - Database connection string
   - Supabase JWT secret and issuer
   - API keys
   - OpenSearch URL (if enabled)

3. **Run EF Core migrations:**
   ```bash
   dotnet ef migrations add InitialCreate
   dotnet ef database update
   ```

4. **Run the API:**
   ```bash
   dotnet run
   ```

5. **Access Swagger UI:**
   Navigate to `https://localhost:5001/swagger` (or http port 5000)

### Docker Deployment

1. **Build and run with Docker Compose:**
   ```bash
   cd backend
   docker-compose up -d
   ```

   This will start:
   - API on port 5000
   - PostgreSQL on port 5432
   - OpenSearch on port 9200
   - OpenSearch Dashboards on port 5601

2. **Set environment variables for JWT:**
   Create a `.env` file in the `backend` folder:
   ```env
   JWT_SECRET=your-supabase-jwt-secret
   JWT_ISSUER=https://your-supabase-project.supabase.co/auth/v1
   ```

3. **Run migrations inside container:**
   ```bash
   docker-compose exec api dotnet ef database update
   ```

## API Endpoints

### Users
- `GET /api/users/profile` - Get current user profile
- `POST /api/users/profile` - Create or update profile

### Workouts
- `GET /api/workouts` - List workouts (with optional date filters)
- `GET /api/workouts/{id}` - Get workout by ID
- `POST /api/workouts` - Create workout
- `PUT /api/workouts/{id}` - Update workout
- `DELETE /api/workouts/{id}` - Delete workout
- `POST /api/workouts/sync` - Sync local workouts to cloud

### Measurements
- `GET /api/measurements` - List measurements
- `POST /api/measurements` - Create measurement
- `DELETE /api/measurements/{id}` - Delete measurement
- `POST /api/measurements/sync` - Sync measurements

### Cycles
- `GET /api/cycles` - List cycles
- `POST /api/cycles` - Create cycle
- `PUT /api/cycles/{id}` - Update cycle
- `DELETE /api/cycles/{id}` - Delete cycle
- `POST /api/cycles/sync` - Sync cycles

### Goals
- `GET /api/goals` - List goals
- `POST /api/goals` - Create goal
- `PUT /api/goals/{id}` - Update goal
- `DELETE /api/goals/{id}` - Delete goal
- `POST /api/goals/sync` - Sync goals

### Records
- `GET /api/records` - List records
- `POST /api/records` - Create record
- `DELETE /api/records/{id}` - Delete record
- `POST /api/records/sync` - Sync records

### Strength Tests (Premium Only)
- `GET /api/strengthtests` - List strength tests
- `POST /api/strengthtests` - Create strength test
- `DELETE /api/strengthtests/{id}` - Delete strength test

## Authentication

All endpoints (except health checks) require JWT authentication. Include the Supabase JWT token in the `Authorization` header:

```
Authorization: Bearer <your-supabase-jwt-token>
```

## Rate Limiting

Default rate limits:
- 60 requests per minute per IP
- 1000 requests per hour per IP

Configure in `appsettings.json` under `IpRateLimiting`.

## Premium Features

Endpoints that require premium access will return `403 Forbidden` if the user's `IsPremium` flag is false. Currently:
- Strength Tests (all operations)

## OpenSearch Logging

All requests and errors are logged to OpenSearch (if enabled). Access dashboards at:
- OpenSearch Dashboards: `http://localhost:5601`
- View logs in indices: `armwrestling-tracker-requests-*` and `armwrestling-tracker-errors-*`

## Connection Pooling

PostgreSQL connection pooling is configured with:
- Min Pool Size: 5
- Max Pool Size: 100
- Connection Lifetime: 300 seconds

Adjust in connection string as needed for production load.

## Production Deployment

1. Update `appsettings.Production.json` with production configuration
2. Set environment variables for secrets (JWT, database passwords)
3. Run migrations on production database
4. Deploy using Docker or to cloud provider (Azure App Service, AWS ECS, etc.)
5. Configure HTTPS and SSL certificates
6. Set up monitoring and logging aggregation
7. Configure auto-scaling based on load

## Health Checks

The API includes a health check endpoint for monitoring. Configure load balancers to check:
- Endpoint: `/health` (to be implemented)
- Expected: 200 OK

## Contributing

Follow .NET coding conventions and add unit/integration tests for new features.

## License

Proprietary - Armwrestling Tracker App
