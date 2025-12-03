# Training Souls Backend API

Production-ready backend API for the Training Souls mobile app (iOS + Android). Built with Next.js 15, TypeScript, Prisma, and PostgreSQL.

## 🚀 Features

- **12 Training Souls** - Complete archetype system with personality matching
- **Quiz System** - 10-question MBTI-style assessment with 5D scoring
- **Review System** - Community reviews with upvote/downvote functionality
- **User Profiles** - Authentication, favorites, quiz history
- **Formula Generation** - Dynamic ingredient dosing based on user profile
- **Rate Limiting** - Spam protection on reviews and quiz submissions
- **Mobile-First** - RESTful API designed for iOS/Android clients

## 📋 Prerequisites

- Node.js 20+ and npm/pnpm
- PostgreSQL database (Neon, Supabase, or local)
- Redis instance (Upstash) for rate limiting

## 🛠️ Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/training_souls"

# Auth (generate secret with: openssl rand -base64 32)
AUTH_SECRET="your-secret-key-here"

# OAuth (optional for Phase 1)
APPLE_CLIENT_ID="..."
GOOGLE_CLIENT_ID="..."
```

### 3. Set Up Database

```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push

# Seed with 12 souls, 10 quiz questions, 14 ingredients
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

Server will start at `http://localhost:3000`

## 📡 API Endpoints

### Base URL

```
http://localhost:3000/api/mobile/v1
```

### Souls

- `GET /souls` - List all 12 Training Souls
- `GET /souls/:slug` - Get soul details

### Quiz

- `GET /quiz/questions` - Get all 10 quiz questions
- `POST /quiz/submit` - Submit quiz answers, get matched soul

### Reviews

- `GET /reviews` - List reviews (filter by soul, rating, sort)
- `POST /reviews` - Create review (auth required)
- `PUT /reviews/:id/vote` - Upvote/downvote review (auth required)

### User

- `GET /user/profile` - Get current user profile (auth required)
- `PUT /user/profile` - Update profile (auth required)
- `GET /user/favorites` - Get favorite souls (auth required)
- `POST /user/favorites` - Add favorite soul (auth required)
- `DELETE /user/favorites/:soulSlug` - Remove favorite (auth required)

### Ingredients

- `GET /ingredients` - Get all ingredients (optional category filter)

See [API_DOCS.md](./API_DOCS.md) for complete documentation.

## 🗄️ Database Schema

### Core Models

- **Soul** - 12 Training Souls with dimensions, formula profiles, warnings
- **QuizQuestion** - 10 questions with scoring options
- **QuizResult** - User quiz submissions with dimension scores
- **Review** - Product reviews linked to souls
- **ReviewVote** - Upvote/downvote tracking
- **User** - User accounts with dominant soul assignment
- **UserFavorite** - Saved souls
- **Ingredient** - 14 supplement ingredients with clinical dosing

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch
```

## 🚀 Deployment

### Deploy to Vercel

1. Push code to GitHub
2. Import project in Vercel dashboard
3. Set environment variables in Vercel settings
4. Deploy!

### Run Database Migrations

```bash
# Production migration
npm run db:migrate:deploy

# Seed production database
npm run db:seed
```

### Database Providers

**Recommended: Neon (Serverless PostgreSQL)**
- Free tier: 500MB storage, 10GB transfer
- Excellent Vercel integration
- [Sign up at neon.tech](https://neon.tech)

**Alternative: Supabase**
- Includes auth, storage, and realtime
- [Sign up at supabase.com](https://supabase.com)

## 📊 Database Studio

Explore your database with Prisma Studio:

```bash
npm run db:studio
```

Opens at `http://localhost:5555`

## 🔐 Authentication (Phase 2)

Authentication is scaffolded with Auth.js v5 but not fully implemented in Phase 1.

Current state:
- ✅ Database schema ready (User, Account, Session tables)
- ✅ Auth utils created (`lib/auth-utils.ts`)
- ⏳ OAuth providers (Apple, Google) - needs configuration
- ⏳ Magic link email - needs SMTP setup

## 📦 Project Structure

```
training-souls-backend/
├── app/
│   └── api/
│       └── mobile/
│           └── v1/
│               ├── souls/
│               ├── quiz/
│               ├── reviews/
│               ├── user/
│               └── ingredients/
├── lib/
│   ├── prisma.ts              # Prisma client
│   ├── api-response.ts        # Response helpers
│   └── auth-utils.ts          # Auth utilities
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Seed script
├── package.json
├── tsconfig.json
└── README.md
```

## 🛡️ Security

- Input validation with Zod schemas
- Rate limiting on review submissions (3/day per user)
- SQL injection prevention (Prisma ORM)
- Parameterized queries
- CORS configured for mobile clients

## 🔄 Development Workflow

1. Make changes to Prisma schema (`prisma/schema.prisma`)
2. Generate Prisma Client: `npm run db:generate`
3. Push changes to DB: `npm run db:push`
4. Update API routes
5. Test locally: `npm run dev`

## 📝 License

Proprietary - 2HLABS

## 🤝 Contributing

This is a private project. Contact the team for access.

---

**Built with ⚡ by 2HLABS**
