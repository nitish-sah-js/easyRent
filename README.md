# EasyRent - Property Rental Platform

A full-stack web application where **property owners** can list rental properties and **tenants** can search, filter, and request rentals. The platform includes authentication, property management, recommendation system, and an approval workflow.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React Native (Expo) |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL |
| Storage | Amazon S3 |
| Auth | JWT |
| Email | NodeMailer (SMTP) |

---

## Features

### STEP 1: Authentication System
- Register as Owner or Tenant
- JWT-based login
- Role-based access control
- bcrypt password hashing

### STEP 2: Owner Dashboard
- Add/edit/delete properties
- Room and Flat management
- S3 image upload support
- View incoming requests

### STEP 3: Tenant Search
- Search by city, area, property type
- Filter by budget, rooms, roommates
- View property details with pricing
- Request to rent properties

### STEP 4: Approval Workflow
- Tenant submits rental request
- Owner receives notification (in-app + email)
- Owner approves/rejects/schedules meeting
- Mock payment to reveal property landmark

### Recommendation System
- Match based on user preferences
- Budget, gender, marital status, occupation
- Location similarity scoring

### Notifications
- In-app notifications
- Email notifications via SMTP

---

## Project Structure

```
EasyRent/
├── backend/
│   ├── src/
│   │   ├── config/          # DB, S3, email, env configuration
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, validation
│   │   ├── models/          # TypeScript interfaces
│   │   ├── routes/          # API endpoint definitions
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Helper functions
│   │   └── app.ts           # Express entry point
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── screens/          # All app screens
    │   ├── components/       # Reusable components
    │   ├── navigation/       # React Navigation setup
    │   ├── services/         # API calls
    │   └── types/            # TypeScript types
    ├── App.tsx
    └── package.json
```

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login user |
| GET | `/auth/profile` | Get current user profile |
| PUT | `/auth/preferences` | Update user preferences |
| GET | `/auth/preferences` | Get user preferences |

### Properties
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/properties/search` | Search properties with filters |
| GET | `/properties/:id` | Get property details |
| POST | `/properties` | Create property (owner only) |
| GET | `/properties/owner/list` | Get owner's properties |
| PUT | `/properties/:id` | Update property (owner only) |
| DELETE | `/properties/:id` | Delete property (owner only) |

### Rooms & Flats
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/properties/rooms` | Add room to property |
| POST | `/properties/flats` | Add flat to property |
| PUT | `/properties/rooms/:id` | Update room |
| PUT | `/properties/flats/:id` | Update flat |

### Rental Requests
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/requests` | Create rental request (tenant) |
| GET | `/requests/owner` | Get owner's requests |
| GET | `/requests/tenant` | Get tenant's requests |
| PUT | `/requests/:id` | Update request status (owner) |
| POST | `/requests/:id/payment` | Complete payment (tenant) |

### Recommendations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/recommendations` | Get personalized recommendations |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notifications` | Get user notifications |
| GET | `/notifications/unread` | Get unread count |
| PUT | `/notifications/:id/read` | Mark as read |
| PUT | `/notifications/read-all` | Mark all as read |

---

## Database Schema

### Users
```json
{ "id", "email", "name", "password", "role": "owner" | "tenant" }
```

### Properties
```json
{ "id", "owner_id", "location": { landmark, area, city, district }, "pics": [], "type": "room" | "flat", "no_of_rooms", "no_of_flats" }
```

### Rooms
```json
{ "id", "property_id", "size", "rent_price", "expected_tenant": { gender, marital_status, occupation, max_roommates } }
```

### Flats
```json
{ "id", "property_id", "rent_price", "no_of_rooms", "bathrooms", "kitchens", "tenant_expectations": { type, max_flatmates } }
```

### Rental Requests
```json
{ "id", "property_id", "tenant_id", "status", "payment_completed", "meeting_time" }
```

---

## Environment Variables

Create `.env` in `backend/` based on `.env.example`:

```env
PORT=5000
DATABASE_URL=your_postgres_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

# AWS S3
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
S3_BUCKET=your_bucket_name
S3_REGION=your_bucket_region

# SMTP
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_email@example.com
SMTP_PASS=your_email_password
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- AWS account (for S3)
- SMTP server (for emails)

### Backend Setup

```bash
cd EasyRent/backend
npm install
```

Create `.env` file with your credentials, then:

```bash
npm run dev        # Development with hot reload
npm run build      # Build for production
npm start          # Run production build
```

### Frontend Setup

```bash
cd EasyRent/frontend
npm install
npx expo start     # Start Expo dev server
```

For iOS/Android build:
```bash
npx expo run:ios
npx expo run:android
```

---

## Security

- bcrypt password hashing
- JWT authentication
- Input validation (express-validator)
- Protected routes with middleware
- Role-based access control (owner/tenant)

---

## License

MIT