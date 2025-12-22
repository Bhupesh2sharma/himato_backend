# Himato Backend

Backend API for Himato - A Sikkim travel itinerary platform powered by Google Gemini AI.

## Features

- AI-powered Sikkim itinerary generation
- User authentication with role-based access (Traveler/Travel Agent)
- Agent-traveler collaboration on shared itineraries
- AI chatbot (Himato) for Sikkim travel queries

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in your credentials:
   - Supabase URL and keys
   - Google Gemini API key
   - JWT secret

3. Run database migrations (see Supabase setup instructions)

4. Start development server:
```bash
npm run dev
```

## API Endpoints

- `/api/auth/*` - Authentication
- `/api/itineraries/*` - Itinerary management
- `/api/agents/*` - Agent features
- `/api/travelers/*` - Traveler features
- `/api/ai/*` - AI chatbot

## Tech Stack

- Node.js + TypeScript
- Express.js
- Supabase (PostgreSQL)
- Google Gemini AI

