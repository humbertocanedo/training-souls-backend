# Training Souls API Documentation

Complete API reference for mobile clients (iOS & Android).

**Base URL:** `https://your-domain.com/api/mobile/v1`

**Authentication:** Bearer token in `Authorization` header (where required)

---

## 📋 Table of Contents

1. [Souls](#souls)
2. [Quiz](#quiz)
3. [Reviews](#reviews)
4. [User](#user)
5. [Ingredients](#ingredients)
6. [Response Format](#response-format)
7. [Error Codes](#error-codes)

---

## Souls

### List All Souls

Get all 12 Training Souls with optional sorting.

```http
GET /souls?sort={alphabetical|intensity|caffeine}
```

**Query Parameters:**
- `sort` (optional): Sort order
  - `alphabetical` - A-Z by name
  - `intensity` - Highest to lowest intensity
  - `caffeine` - Highest to lowest caffeine
  - Default: `displayOrder`

**Response:**

```json
{
  "success": true,
  "data": {
    "souls": [
      {
        "id": "uuid",
        "name": "GORILLA RAGE",
        "slug": "gorilla-rage",
        "emoji": "🦍",
        "tagline": "UNSTOPPABLE FORCE",
        "description": "You are THE DESTROYER...",
        "traits": ["Explosive, aggressive, maximum intensity"],
        "athleteTypes": ["Powerlifters", "Strongman"],
        "dimensionIntensity": "explosive",
        "dimensionDuration": "sprint",
        "dimensionFocus": "aggressive",
        "dimensionEnergyPattern": "burst",
        "dimensionStimTolerance": "high",
        "caffeineMin": 250,
        "caffeineMax": 350,
        "pumpLevel": "maximum",
        "strengthFocus": "heavy",
        "enduranceFocus": "light",
        "focusLevel": "high",
        "intensity": 9,
        "warnings": ["Not for evening workouts..."]
      }
    ],
    "count": 12
  }
}
```

---

### Get Soul by Slug

Get detailed information about a specific soul.

```http
GET /souls/:slug
```

**Path Parameters:**
- `slug` (required): Soul identifier (e.g., `gorilla-rage`)

**Response:**

```json
{
  "success": true,
  "data": {
    "soul": {
      "id": "uuid",
      "name": "GORILLA RAGE",
      "slug": "gorilla-rage",
      ...
      "reviewCount": 42
    }
  }
}
```

---

## Quiz

### Get Quiz Questions

Retrieve all 10 quiz questions.

```http
GET /quiz/questions
```

**Response:**

```json
{
  "success": true,
  "data": {
    "questions": [
      {
        "id": "uuid",
        "questionId": "q1-approach",
        "text": "How do you approach your training?",
        "questionType": "single-select",
        "dimension": "intensity",
        "order": 1,
        "options": [
          {
            "id": "destroy",
            "text": "Maximum aggression - Destroy everything in my path",
            "scores": { "intensity": 100, "focus": 100, "energy": 90 }
          }
        ]
      }
    ],
    "count": 10
  }
}
```

---

### Submit Quiz

Submit quiz answers and get matched soul.

```http
POST /quiz/submit
Content-Type: application/json
```

**Request Body:**

```json
{
  "answers": {
    "q1-approach": "destroy",
    "q2-drive": "domination",
    "q3-adversity": "rage",
    "q4-session-type": "brutal",
    "q5-energy-flow": "lightning",
    "q6-caffeine-spirit": "warrior",
    "q7-timing": "dawn",
    "q8-primary-goal": "max-strength",
    "q9-body-size": "powerful",
    "q10-considerations": ["none-apply"]
  }
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "matchedSoul": {
      "id": "uuid",
      "name": "GORILLA RAGE",
      "slug": "gorilla-rage",
      "emoji": "🦍",
      "tagline": "UNSTOPPABLE FORCE",
      "description": "...",
      "traits": [...],
      "athleteTypes": [...],
      "warnings": [...]
    },
    "matchPercentage": 95,
    "dimensionScores": {
      "intensity": 95,
      "duration": 10,
      "focus": 90,
      "energy": 100,
      "stimTolerance": 100
    },
    "allSoulScores": {
      "gorilla-rage": 100,
      "dragon-blood": 82,
      ...
    },
    "quizResultId": "uuid"
  }
}
```

---

## Reviews

### List Reviews

Get reviews with filtering and pagination.

```http
GET /reviews?soulSlug={slug}&rating={1-5}&sort={top|recent}&page={1}&limit={20}
```

**Query Parameters:**
- `soulSlug` (optional): Filter by soul
- `rating` (optional): Filter by rating (1-5)
- `sort` (optional): `top` (by upvotes) or `recent` (default)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (max 50, default: 20)

**Response:**

```json
{
  "success": true,
  "data": {
    "reviews": [
      {
        "id": "uuid",
        "productName": "Brand X Pre-Workout",
        "rating": 5,
        "text": "Amazing energy and focus!",
        "upvotes": 42,
        "downvotes": 2,
        "createdAt": "2024-01-15T10:30:00Z",
        "user": {
          "id": "uuid",
          "name": "John Doe",
          "avatarUrl": "https://..."
        },
        "soul": {
          "id": "uuid",
          "name": "GORILLA RAGE",
          "slug": "gorilla-rage",
          "emoji": "🦍"
        }
      }
    ]
  },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "hasMore": true
  }
}
```

---

### Create Review

Submit a new product review.

```http
POST /reviews
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "soulSlug": "gorilla-rage",
  "productName": "Brand X Pre-Workout",
  "rating": 5,
  "text": "This product matched my Gorilla Rage soul perfectly! Energy was insane, pump was maximum, and I crushed my PR on squats. Highly recommend for high-intensity lifters."
}
```

**Validation:**
- `soulSlug`: Must be valid soul slug
- `productName`: 1-200 characters
- `rating`: Integer 1-5
- `text`: 10-2000 characters
- Rate limit: 3 reviews per 24 hours

**Response:**

```json
{
  "success": true,
  "data": {
    "review": {
      "id": "uuid",
      "productName": "Brand X Pre-Workout",
      "rating": 5,
      "text": "...",
      "upvotes": 0,
      "downvotes": 0,
      "createdAt": "2024-01-15T10:30:00Z",
      "user": { ... },
      "soul": { ... }
    }
  }
}
```

---

### Vote on Review

Upvote or downvote a review.

```http
PUT /reviews/:id/vote
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "voteType": "upvote"
}
```

**Values:**
- `upvote` - Upvote the review
- `downvote` - Downvote the review

**Behavior:**
- First vote: Adds vote
- Second vote (same type): Removes vote (toggle off)
- Second vote (different type): Changes vote

**Response:**

```json
{
  "success": true,
  "data": {
    "action": "added",
    "voteType": "upvote"
  }
}
```

---

## User

### Get Profile

Get current user profile with dominant soul and stats.

```http
GET /user/profile
Authorization: Bearer {token}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "avatarUrl": "https://...",
      "dominantSoul": {
        "id": "uuid",
        "name": "GORILLA RAGE",
        "slug": "gorilla-rage",
        "emoji": "🦍",
        "tagline": "UNSTOPPABLE FORCE"
      },
      "weightCategory": "powerful",
      "trainingTime": "morning",
      "sensitivities": [],
      "stats": {
        "reviewsCount": 5,
        "favoritesCount": 3,
        "quizzesTaken": 2
      },
      "createdAt": "2024-01-01T00:00:00Z"
    }
  }
}
```

---

### Update Profile

Update user profile information.

```http
PUT /user/profile
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "name": "John Doe",
  "weightCategory": "powerful",
  "trainingTime": "morning",
  "sensitivities": ["sleep-priority"]
}
```

**Fields:**
- `name` (optional): Display name
- `weightCategory` (optional): `compact` | `athletic` | `powerful` | `massive`
- `trainingTime` (optional): `morning` | `afternoon` | `evening` | `night`
- `sensitivities` (optional): Array of strings

**Response:**

```json
{
  "success": true,
  "data": {
    "user": { ... }
  }
}
```

---

### Get Favorites

Get user's favorite souls.

```http
GET /user/favorites
Authorization: Bearer {token}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "favorites": [
      {
        "id": "uuid",
        "soul": {
          "id": "uuid",
          "name": "GORILLA RAGE",
          "slug": "gorilla-rage",
          "emoji": "🦍",
          "tagline": "UNSTOPPABLE FORCE",
          "description": "...",
          "caffeineMin": 250,
          "caffeineMax": 350,
          "intensity": 9
        },
        "addedAt": "2024-01-10T12:00:00Z"
      }
    ],
    "count": 3
  }
}
```

---

### Add Favorite

Add a soul to favorites.

```http
POST /user/favorites
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "soulSlug": "gorilla-rage"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "favorite": {
      "id": "uuid",
      "soul": { ... },
      "addedAt": "2024-01-15T10:30:00Z"
    }
  }
}
```

---

### Remove Favorite

Remove a soul from favorites.

```http
DELETE /user/favorites/:soulSlug
Authorization: Bearer {token}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "message": "Favorite removed successfully"
  }
}
```

---

## Ingredients

### List Ingredients

Get all supplement ingredients, optionally filtered by category.

```http
GET /ingredients?category={energy|pump|strength|endurance|focus|hydration}
```

**Query Parameters:**
- `category` (optional): Filter by category

**Response:**

```json
{
  "success": true,
  "data": {
    "ingredients": [
      {
        "id": "uuid",
        "name": "Caffeine Anhydrous",
        "category": "energy",
        "description": "Pure caffeine that increases alertness, energy, and focus",
        "benefits": ["Increased energy", "Enhanced focus"],
        "dosageMin": 100,
        "dosageMax": 400,
        "dosageUnit": "mg",
        "scienceRating": 5,
        "caffeineContent": 1
      }
    ],
    "grouped": {
      "energy": [...],
      "pump": [...],
      "strength": [...],
      "endurance": [...],
      "focus": [...],
      "hydration": [...]
    },
    "count": 14
  }
}
```

---

## Response Format

All API responses follow this structure:

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "meta": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": { ... }
  }
}
```

---

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Authentication required or invalid token |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 400 | Invalid request data |
| `INTERNAL_ERROR` | 500 | Server error |

### Common Error Scenarios

**Authentication Required:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

**Validation Error:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid review data",
    "details": [
      {
        "path": ["text"],
        "message": "String must contain at least 10 character(s)"
      }
    ]
  }
}
```

**Rate Limit Exceeded:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "You can only submit 3 reviews per day. Please try again later."
  }
}
```

---

## Authentication

### Magic Link Authentication

Send a magic link to user's email for passwordless authentication.

```http
POST /auth/magic-link
Content-Type: application/json
```

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Magic link sent successfully",
    "email": "user@example.com"
  }
}
```

**Rate Limit:** 3 requests per hour per email/IP

---

### Verify Magic Link

Verify magic link token and authenticate user. This endpoint is called when user clicks the link in their email.

```http
GET /auth/verify-magic-link?token={token}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": null,
      "emailVerified": "2024-01-15T10:30:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "expiresIn": 2592000
    }
  }
}
```

**Token Expiration:**
- Access Token: 30 days
- Refresh Token: 90 days
- Magic Link: 15 minutes

---

### Refresh Access Token

Refresh an expired access token using a refresh token.

```http
POST /auth/refresh
Content-Type: application/json
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 2592000
  }
}
```

**Rate Limit:** 10 requests per hour per user

---

### Logout

Revoke refresh tokens to log out.

```http
POST /auth/logout
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "allDevices": false
}
```

**Parameters:**
- `refreshToken` (optional): Specific token to revoke
- `allDevices` (optional): If true, revokes all tokens for user

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

---

## Formula Generation

### Generate Personalized Formula

Generate a personalized supplement formula based on soul and quiz answers.

```http
POST /formula/generate
Content-Type: application/json
```

**Request Body:**
```json
{
  "soulId": "uuid",
  "answers": {
    "q1-approach": "destroy",
    "q2-drive": "domination",
    "q3-adversity": "rage",
    "q4-session-type": "brutal",
    "q5-energy-flow": "lightning",
    "q6-caffeine-spirit": "warrior",
    "q7-timing": "dawn",
    "q8-primary-goal": "max-strength",
    "q9-body-size": "powerful",
    "q10-considerations": ["none-apply"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "formula": {
      "id": "formula_123",
      "soulName": "GORILLA RAGE",
      "totalCaffeine": 300,
      "ingredients": [
        {
          "name": "Caffeine Anhydrous",
          "category": "energy",
          "dosage": 300,
          "unit": "mg",
          "reason": "Maximum energy and aggression",
          "ingredient": {
            "id": "uuid",
            "name": "Caffeine Anhydrous",
            "description": "Pure caffeine...",
            "dosageMin": 100,
            "dosageMax": 400,
            "dosageUnit": "mg",
            "scienceRating": 5,
            "caffeineContent": 1
          }
        }
      ]
    }
  }
}
```

---

## Authentication Flow

### For Mobile & Web Clients

1. **Send Magic Link**
   - Call `POST /auth/magic-link` with user's email
   - User receives email with link

2. **Verify Link**
   - User clicks link in email
   - App calls `GET /auth/verify-magic-link?token={token}`
   - Receives access token and refresh token
   - Store tokens securely (iOS Keychain, web localStorage)

3. **Authenticated Requests**
   - Include access token in header: `Authorization: Bearer {token}`
   - Access token valid for 30 days

4. **Token Refresh**
   - When access token expires, call `POST /auth/refresh` with refresh token
   - Receive new access token
   - Refresh token valid for 90 days

5. **Logout**
   - Call `POST /auth/logout` with refresh token
   - Optionally revoke all devices

---

## Rate Limits

| Endpoint | Limit |
|----------|-------|
| POST /auth/magic-link | 3 per hour per email/IP |
| POST /auth/refresh | 10 per hour per user |
| POST /reviews | 3 per 24 hours per user |
| POST /quiz/submit | 10 per hour per IP |
| All other endpoints | No limit |

Rate limiting uses Upstash Redis with in-memory fallback.

---

**API Version:** v1
**Last Updated:** January 2025
**Authentication:** ✅ Implemented
