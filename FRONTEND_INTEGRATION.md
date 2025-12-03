# Frontend Integration Guide

This guide explains how to integrate the 2HLABS web app with the unified backend API.

## 🎯 Overview

The backend is now the **single source of truth** for both iOS and web clients. All quiz logic, formula generation, and data management happens server-side.

## 📦 What's Provided

### Backend Services
- **Authentication** - Magic link email auth with JWT bearer tokens
- **Quiz Engine** - 5D personality assessment with archetype matching
- **Formula Generator** - Personalized supplement formulas based on user profile
- **Rate Limiting** - Upstash Redis with in-memory fallback
- **Data APIs** - Souls, ingredients, reviews, user profiles

### Frontend API Client
Location: `2HLABS/src/lib/api.ts`

```typescript
import { api, auth } from '@/lib/api';
```

## 🚀 Quick Start

### 1. Environment Setup

Create `.env` in your Vite project root:

```env
VITE_API_URL=http://localhost:3000/api/mobile/v1
```

For production:
```env
VITE_API_URL=https://your-backend.vercel.app/api/mobile/v1
```

### 2. Start Backend

```bash
cd training-souls-backend
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Backend runs at `http://localhost:3000`

### 3. Update Frontend Data Flow

The API client is already created at `2HLABS/src/lib/api.ts`. Now update your pages:

## 📝 Migration Checklist

### Replace Static Data with API Calls

#### ✅ Souls Page (`src/pages/AllSouls.tsx`)

**Before:**
```typescript
import { ARCHETYPES } from '../data/archetypes';
// Uses local ARCHETYPES array
```

**After:**
```typescript
import { api } from '../lib/api';

function AllSouls() {
  const [souls, setSouls] = useState([]);

  useEffect(() => {
    api.souls.list().then(({ souls }) => setSouls(souls));
  }, []);

  return <div>{/* Render souls */}</div>;
}
```

#### ✅ Quiz Flow (`src/pages/FormulaGenerator.tsx`)

**Before:**
```typescript
import { getArchetypeResult } from '../utils/archetypeMatching';
import { generateArchetypeFormula } from '../utils/archetypeFormulaGenerator';

// Calculate locally
const result = getArchetypeResult(answers);
const formula = generateArchetypeFormula(result.archetype, answers, userContext);
```

**After:**
```typescript
import { api } from '../lib/api';

// Submit to backend
const result = await api.quiz.submit(answers);
const { formula } = await api.formula.generate(result.matchedSoul.id, answers);

// Backend returns same structure
console.log(result.matchedSoul); // Same as archetype
console.log(result.dimensionScores);
console.log(formula.ingredients);
```

#### ✅ Ingredients Page (`src/pages/Ingredients.tsx`)

**Before:**
```typescript
import { INGREDIENTS } from '../data/ingredients';
```

**After:**
```typescript
import { api } from '../lib/api';

const { ingredients } = await api.ingredients.list();
// Optional: Filter by category
const energyIngredients = await api.ingredients.list('energy');
```

### Optional: Authentication Integration

The backend supports email magic link authentication for saving quiz results and favorites.

```typescript
// Send magic link
await api.auth.sendMagicLink('user@example.com');

// After user clicks link, tokens are stored automatically
// Check if authenticated
if (auth.isAuthenticated()) {
  const { user } = await api.user.getProfile();
  console.log('User:', user);
}

// Logout
await api.auth.logout(auth.getRefreshToken()!);
auth.clearTokens();
```

## 🔄 Data Format Compatibility

The backend returns data in the **exact same format** as your existing frontend types.

### Soul/Archetype
```typescript
{
  id: string;
  name: string;
  slug: string;
  emoji: string;
  tagline: string;
  description: string;
  traits: string[];
  athleteTypes: string[];
  dimensions: {
    intensity: 'explosive' | 'steady' | 'mixed';
    duration: 'sprint' | 'marathon' | 'mixed';
    focus: 'aggressive' | 'controlled' | 'flow';
    energyPattern: 'burst' | 'sustained' | 'balanced';
    stimTolerance: 'none' | 'low' | 'moderate' | 'high';
  };
  formulaProfile: {
    caffeineRange: [number, number];
    pumpLevel: string;
    strengthFocus: string;
    enduranceFocus: string;
    focusLevel: string;
    intensity: number;
  };
  warnings: string[];
}
```

### Formula
```typescript
{
  id: string;
  soulName: string;
  totalCaffeine: number;
  ingredients: Array<{
    ingredient: {
      id: string;
      name: string;
      category: string;
      description: string;
      dosageMin: number;
      dosageMax: number;
      dosageUnit: string;
      scienceRating: number;
      caffeineContent: number | null;
    };
    dosage: number;
    unit: string;
    reason: string;
  }>;
}
```

## 🧪 Testing Migration

### Test Checklist

1. **Start backend** - Ensure it's running on port 3000
2. **Update VITE_API_URL** - Point to `http://localhost:3000/api/mobile/v1`
3. **Test quiz flow** - Complete quiz, verify results match old behavior
4. **Test souls page** - Verify all 12 souls load from API
5. **Test ingredients** - Verify 14 ingredients load from API
6. **Test formula generation** - Verify formula matches old algorithm

### Debugging

```typescript
// Enable API logging
const response = await api.quiz.submit(answers);
console.log('Quiz result:', response);

// Check backend logs
// In training-souls-backend terminal, you'll see:
// POST /api/mobile/v1/quiz/submit
```

## 🎨 No UI Changes Required

The API client is designed to be a **drop-in replacement**. Your existing UI components don't need to change - just swap the data source from local imports to API calls.

## 📚 Additional Features

### Reviews (Requires Auth)
```typescript
// List reviews for a soul
const { reviews } = await api.reviews.list({ soulSlug: 'gorilla-rage' });

// Create review (requires auth)
await api.reviews.create({
  soulSlug: 'gorilla-rage',
  productName: 'My Pre-Workout',
  rating: 5,
  text: 'Amazing energy!',
});

// Vote on review (requires auth)
await api.reviews.vote(reviewId, 'upvote');
```

### User Favorites (Requires Auth)
```typescript
// Get favorites
const { favorites } = await api.user.getFavorites();

// Add favorite
await api.user.addFavorite('gorilla-rage');

// Remove favorite
await api.user.removeFavorite('gorilla-rage');
```

## 🚧 Fallback Mode

If you want to keep the ability to run without the backend (for development), create a feature flag:

```typescript
// src/lib/config.ts
export const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true';

// In components
import { USE_BACKEND } from './lib/config';

const souls = USE_BACKEND
  ? await api.souls.list()
  : { souls: ARCHETYPES };
```

Set in `.env`:
```env
VITE_USE_BACKEND=true  # Use backend
VITE_USE_BACKEND=false # Use local data
```

## 📞 Support

For integration issues:
- Check backend logs: `cd training-souls-backend && npm run dev`
- Verify API URL in `.env`
- Ensure database is seeded: `npm run db:seed`
- Check network tab in browser dev tools

## 🎯 Next Steps

1. ✅ API client created
2. Update `FormulaGenerator.tsx` to use backend quiz submission
3. Update `AllSouls.tsx` to fetch from API
4. Update `Ingredients.tsx` to fetch from API
5. (Optional) Add authentication UI for reviews/favorites
6. Deploy backend to Vercel
7. Update production `VITE_API_URL`

---

**That's it!** The backend handles all business logic, so your frontend just needs to call the API instead of local functions.
