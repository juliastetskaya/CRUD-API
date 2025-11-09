# CRUD API

A simple RESTful CRUD API for managing user records, built with Node.js and TypeScript. The application supports both single-process and multi-process (cluster) modes with load balancing.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (version 14.x or higher recommended)
- **npm** (comes with Node.js)

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd crud-api
```

2. Install dependencies:

```bash
npm install
```

3. Create environment configuration:

```bash
cp .env.example .env
```

The default configuration uses port 4000. You can modify the `.env` file to change settings:

```env
PORT=4000
NODE_ENV=development
```

## Configuration

The application can be configured using environment variables:

| Variable   | Description                               | Default       |
| ---------- | ----------------------------------------- | ------------- |
| `PORT`     | Port number for the server                | `4000`        |
| `NODE_ENV` | Environment mode (development/production) | `development` |

## Running the Application

### Development Mode (Single Process)

Run the server with hot reload enabled:

```bash
npm run start:dev
```

The server will start on `http://localhost:4000` (or your configured port).

### Production Mode (Single Process)

Build and run the optimized production version:

```bash
npm run start:prod
```

This command:

1. Compiles TypeScript to JavaScript in the `dist/` directory
2. Runs the compiled server

### Multi-Process Mode (Cluster with Load Balancing)

Run the server in cluster mode with load balancing:

```bash
npm run start:multi
```

This mode:

- Spawns worker processes based on available CPU cores (CPU count - 1)
- Creates a load balancer on the main port (e.g., 4000)
- Distributes workers across sequential ports (e.g., 4001, 4002, 4003...)
- Implements round-robin load balancing
- Synchronizes data across all workers using IPC
- Automatically restarts crashed workers

**Example output:**

```
Primary PID=12345. Spawning 3 workers.
Worker 12346 starting on port 4001 (localhost:4001/api)
Worker 12347 starting on port 4002 (localhost:4002/api)
Worker 12348 starting on port 4003 (localhost:4003/api)
Load balancer listening on http://localhost:4000/api
Workers will listen on ports: 4001, 4002, 4003
```

## API Documentation

### Base URL

```
http://localhost:4000/api
```

### Endpoints

#### 1. Get All Users

**GET** `/api/users`

Returns an array of all users.

**Response:**

- Status: `200 OK`
- Body: Array of user objects

**Example:**

```bash
curl http://localhost:4000/api/users
```

**Response:**

```json
[
  {
    "id": "a3bb189e-8bf9-3888-9912-ace4e6543002",
    "username": "Mike",
    "age": 25,
    "hobbies": ["reading", "cycling"]
  }
]
```

#### 2. Get User by ID

**GET** `/api/users/{userId}`

Returns a specific user by their UUID.

**Parameters:**

- `userId` (path) - Valid UUID v4

**Response:**

- Status: `200 OK` - User found
- Status: `400 Bad Request` - Invalid UUID format
- Status: `404 Not Found` - User doesn't exist

**Example:**

```bash
curl http://localhost:4000/api/users/a3bb189e-8bf9-3888-9912-ace4e6543002
```

**Response:**

```json
{
  "id": "a3bb189e-8bf9-3888-9912-ace4e6543002",
  "username": "Mike",
  "age": 25,
  "hobbies": ["reading", "cycling"]
}
```

#### 3. Create User

**POST** `/api/users`

Creates a new user.

**Request Body:**

```json
{
  "username": "string",
  "age": "number",
  "hobbies": ["string"]
}
```

**Response:**

- Status: `201 Created` - User created successfully
- Status: `400 Bad Request` - Invalid request body
- Header: `Location: /api/users/{userId}`

**Example:**

```bash
curl -X POST http://localhost:4000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "username": "Alice",
    "age": 28,
    "hobbies": ["painting", "yoga"]
  }'
```

**Response:**

```json
{
  "id": "b4cc289f-9cg0-4999-0023-bdf5f7654113",
  "username": "Alice",
  "age": 28,
  "hobbies": ["painting", "yoga"]
}
```

#### 4. Update User

**PUT** `/api/users/{userId}`

Updates an existing user. All fields are optional.

**Parameters:**

- `userId` (path) - Valid UUID v4

**Request Body (partial update):**

```json
{
  "username": "string (optional)",
  "age": "number (optional)",
  "hobbies": ["string"] (optional)
}
```

**Response:**

- Status: `200 OK` - User updated successfully
- Status: `400 Bad Request` - Invalid UUID or request body
- Status: `404 Not Found` - User doesn't exist

**Example:**

```bash
curl -X PUT http://localhost:4000/api/users/b4cc289f-9cg0-4999-0023-bdf5f7654113 \
  -H "Content-Type: application/json" \
  -d '{
    "age": 29
  }'
```

**Response:**

```json
{
  "id": "b4cc289f-9cg0-4999-0023-bdf5f7654113",
  "username": "Alice",
  "age": 29,
  "hobbies": ["painting", "yoga"]
}
```

#### 5. Delete User

**DELETE** `/api/users/{userId}`

Deletes a user by their UUID.

**Parameters:**

- `userId` (path) - Valid UUID v4

**Response:**

- Status: `204 No Content` - User deleted successfully
- Status: `400 Bad Request` - Invalid UUID format
- Status: `404 Not Found` - User doesn't exist

**Example:**

```bash
curl -X DELETE http://localhost:4000/api/users/b4cc289f-9cg0-4999-0023-bdf5f7654113
```
