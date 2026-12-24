# API Documentation

The OpenAPI document is available at `/v3/api-docs` and Swagger UI is available
at `/swagger-ui/index.html`.

## Authentication

JWT authentication uses `Authorization: Bearer <token>`.

The JWT secret is provided by `JWT_SECRET` and must be at least 32 bytes.
Tokens expire after `JWT_EXPIRATION_SECONDS` seconds.

### Register

`POST /api/auth/register`

Request:

```json
{
  "fullName": "Eco User",
  "email": "eco@example.com",
  "password": "password123"
}
```

Response: `201 Created`

```json
{
  "token": "<jwt>",
  "tokenType": "Bearer",
  "expiresAt": "2026-12-25T..."
}
```

### Login

`POST /api/auth/login`

Request:

```json
{
  "email": "eco@example.com",
  "password": "password123"
}
```

Response: `200 OK` with the same response shape as registration.

### Logout

`POST /api/auth/logout`

Requires authentication. Returns `204 No Content`. Logout is stateless; clients
must discard the token.

## Waste classification

### Compatibility endpoint

`GET /api/waste?item=<label>`

Requires authentication. Returns the existing direct `WasteItem` response:

```json
{
  "name": "Mobile Phone",
  "isHazardous": true,
  "dangerDetails": "FIRE RISK: Lithium Battery",
  "components": ["Lithium-Ion Battery"],
  "recyclingSteps": "...",
  "safeHandling": "...",
  "source": "Legacy application behavior; safety review pending",
  "reviewStatus": "legacy-unreviewed",
  "reviewRequired": true
}
```

Known items are recorded in the scan history. Unknown items are not recorded.

### Versioned endpoint

`GET /api/v1/waste?item=<label>`

Requires authentication. Returns:

```json
{
  "data": {
    "name": "Mobile Phone",
    "isHazardous": true,
    "dangerDetails": "...",
    "components": [],
    "recyclingSteps": "..."
  },
  "timestamp": "..."
}
```

## Scan history

### Compatibility endpoint

`GET /api/history`

Requires authentication. Returns the existing direct array of scans.

### Versioned paginated endpoint

`GET /api/v1/history?page=0&size=20&sort=timestamp,desc`

Requires authentication. Returns:

The requested page size is capped at `100`.

```json
{
  "data": {
    "content": [
      {
        "id": 1,
        "itemName": "Mobile Phone",
        "category": "Hazardous",
        "timestamp": "2026-12-24 14:00"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1
  },
  "timestamp": "..."
}
```

## Error responses

Errors use a structured response:

```json
{
  "timestamp": "...",
  "status": 400,
  "error": "Bad Request",
  "message": "Request validation failed.",
  "path": "/api/auth/register",
  "fieldErrors": {
    "email": "must be a well-formed email address"
  }
}
```

Authentication failures return `401`. Authorization failures return `403`.
Duplicate registration returns `409`.
