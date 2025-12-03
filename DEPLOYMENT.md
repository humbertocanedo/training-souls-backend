# 🚀 Deployment Guide - Training Souls Backend

Complete step-by-step deployment guide for Vercel + Neon (PostgreSQL).

---

## Prerequisites

✅ GitHub account with repository access
✅ Vercel account ([vercel.com](https://vercel.com))
✅ Neon account ([neon.tech](https://neon.tech))
✅ Local development environment working

---

## Step 1: Set Up Database (Neon)

### 1.1 Create Neon Project

1. Go to [console.neon.tech](https://console.neon.tech)
2. Click **"New Project"**
3. Configure:
   - **Name:** `training-souls-production`
   - **Region:** Choose closest to your users
   - **PostgreSQL Version:** 16 (latest)
4. Click **"Create Project"**

### 1.2 Get Connection String

1. In your Neon project dashboard, click **"Connection Details"**
2. Copy the **connection string** (format: `postgresql://user:password@host/dbname`)
3. Save it - you'll need it for Vercel environment variables

Example:
```
postgresql://user:abc123xyz@ep-cool-sound-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
```

### 1.3 Test Connection (Optional)

```bash
# Add connection string to .env
DATABASE_URL="your-neon-connection-string"

# Test connection
npm run db:generate
npm run db:push
```

---

## Step 2: Deploy to Vercel

### 2.1 Push Code to GitHub

```bash
# Initialize git (if not already)
git init
git add .
git commit -m "Initial commit - Training Souls Backend API"

# Create GitHub repo and push
git remote add origin https://github.com/your-username/training-souls-backend.git
git branch -M main
git push -u origin main
```

### 2.2 Import Project in Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Git Repository"**
3. Select your GitHub repository: `training-souls-backend`
4. Configure project:
   - **Framework Preset:** Next.js
   - **Root Directory:** `./` (leave default)
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
5. Click **"Deploy"** (it will fail first - we need env vars)

### 2.3 Configure Environment Variables

1. In Vercel project dashboard, go to **Settings → Environment Variables**
2. Add the following variables:

#### Required Variables

| Variable | Value | Notes |
|----------|-------|-------|
| `DATABASE_URL` | Your Neon connection string | From Step 1.2 |
| `AUTH_SECRET` | Generate: `openssl rand -base64 32` | For session signing |
| `NODE_ENV` | `production` | Production mode |
| `API_VERSION` | `v1` | API version |

#### Optional (OAuth - Phase 2)

| Variable | Value | Notes |
|----------|-------|-------|
| `NEXTAUTH_URL` | `https://your-domain.vercel.app` | Your Vercel URL |
| `APPLE_CLIENT_ID` | Your Apple Client ID | From Apple Developer |
| `APPLE_TEAM_ID` | Your Apple Team ID | From Apple Developer |
| `GOOGLE_CLIENT_ID` | Your Google Client ID | From Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Your Google Client Secret | From Google Cloud Console |

#### Optional (Email - Phase 2)

| Variable | Value | Notes |
|----------|-------|-------|
| `EMAIL_SERVER_HOST` | `smtp.gmail.com` | SMTP server |
| `EMAIL_SERVER_PORT` | `587` | SMTP port |
| `EMAIL_SERVER_USER` | `your-email@gmail.com` | SMTP username |
| `EMAIL_SERVER_PASSWORD` | Your app password | Gmail app password |
| `EMAIL_FROM` | `noreply@2hlabs.com` | From address |

3. Click **"Save"** for each variable

### 2.4 Redeploy

1. Go to **Deployments** tab
2. Click **"Redeploy"** on the latest deployment
3. Wait for build to complete (~2 minutes)
4. You should see **"Deployment Complete ✅"**

---

## Step 3: Run Database Migrations

### 3.1 Install Vercel CLI (if not installed)

```bash
npm install -g vercel
```

### 3.2 Link Project

```bash
vercel link
```

Follow prompts to link to your Vercel project.

### 3.3 Run Migrations

```bash
# Pull environment variables
vercel env pull .env.local

# Generate Prisma Client
npm run db:generate

# Run migrations
npx prisma migrate deploy

# Seed database
npm run db:seed
```

**Output should show:**
```
🌱 Starting database seed...
📦 Seeding Training Souls...
✅ Seeded 12 Training Souls
📦 Seeding Quiz Questions...
✅ Seeded 10 Quiz Questions
📦 Seeding Ingredients...
✅ Seeded 14 Ingredients
🎉 Database seeding completed successfully!
```

---

## Step 4: Verify Deployment

### 4.1 Test Homepage

Visit: `https://your-project.vercel.app`

You should see the API homepage with status "Online ✅"

### 4.2 Test API Endpoints

#### Test 1: Get All Souls
```bash
curl https://your-project.vercel.app/api/mobile/v1/souls
```

Expected: JSON with 12 souls

#### Test 2: Get Quiz Questions
```bash
curl https://your-project.vercel.app/api/mobile/v1/quiz/questions
```

Expected: JSON with 10 questions

#### Test 3: Submit Quiz (Basic)
```bash
curl -X POST https://your-project.vercel.app/api/mobile/v1/quiz/submit \
  -H "Content-Type: application/json" \
  -d '{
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
  }'
```

Expected: JSON with matched soul (likely Gorilla Rage)

### 4.3 Check Database

```bash
# Open Prisma Studio (local, connected to production)
npm run db:studio
```

Verify:
- ✅ 12 Souls exist
- ✅ 10 QuizQuestions exist
- ✅ 14 Ingredients exist

---

## Step 5: Configure Custom Domain (Optional)

### 5.1 Add Domain in Vercel

1. Go to **Settings → Domains**
2. Click **"Add Domain"**
3. Enter your domain: `api.2hlabs.com`
4. Follow DNS configuration instructions

### 5.2 Update DNS

Add these records to your DNS provider:

| Type | Name | Value |
|------|------|-------|
| CNAME | api | cname.vercel-dns.com |

Wait 5-10 minutes for DNS propagation.

### 5.3 Update Environment Variables

Update `NEXTAUTH_URL` to your custom domain:
```
NEXTAUTH_URL=https://api.2hlabs.com
```

---

## Step 6: Monitoring & Maintenance

### 6.1 Vercel Dashboard

Monitor:
- **Deployments:** Build status, logs
- **Analytics:** Request counts, response times
- **Logs:** Runtime logs, errors

### 6.2 Neon Dashboard

Monitor:
- **Metrics:** CPU, Memory, Storage
- **Queries:** Slow queries, query stats
- **Connections:** Active connections

### 6.3 Set Up Alerts (Optional)

#### Vercel Notifications
- Settings → Notifications
- Enable: Deployment failures, Production errors

#### Neon Notifications
- Project Settings → Notifications
- Enable: High CPU, Storage warnings

---

## Troubleshooting

### Issue: Build Fails with "MODULE_NOT_FOUND"

**Fix:** Ensure all dependencies are in `package.json`:
```bash
npm install
git add package.json package-lock.json
git commit -m "Update dependencies"
git push
```

### Issue: Database Connection Error

**Fix:** Verify `DATABASE_URL` in Vercel env vars:
1. Check connection string format
2. Ensure `?sslmode=require` is appended
3. Test connection locally first

### Issue: API Returns 404

**Fix:** Check API routes are in correct directory:
```
app/api/mobile/v1/[endpoint]/route.ts
```

### Issue: Prisma Client Not Generated

**Fix:** Run build command with Prisma generation:
```json
// package.json
"build": "prisma generate && next build"
```

---

## Post-Deployment Checklist

- [ ] Backend deployed successfully to Vercel
- [ ] Database created and seeded in Neon
- [ ] All API endpoints responding (test with cURL)
- [ ] Environment variables configured
- [ ] Custom domain configured (if applicable)
- [ ] Monitoring set up (Vercel Analytics + Neon Metrics)
- [ ] API documentation updated with production URL
- [ ] iOS app updated with production API URL

---

## Rollback Procedure

If deployment has issues:

1. Go to **Vercel → Deployments**
2. Find previous working deployment
3. Click **"••• → Promote to Production"**
4. Deployment reverts instantly

---

## Production URLs

- **API Base:** `https://your-project.vercel.app/api/mobile/v1`
- **Homepage:** `https://your-project.vercel.app`
- **Documentation:** `https://your-project.vercel.app/API_DOCS.md`

---

## Next Steps

1. ✅ **Backend is live!**
2. 🔄 Update iOS app with production API URL
3. 🔐 Implement Auth.js (Phase 2)
4. 🚀 Deploy iOS app to TestFlight

---

**🎉 Deployment Complete!**

Your Training Souls backend is now live and ready for the iOS app.
