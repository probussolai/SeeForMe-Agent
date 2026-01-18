# SeeForMe Agent

## Overview

SeeForMe is an AI accessibility assistant designed for partially sighted users. It reads text and describes surroundings through a phone's camera, responding with natural audio output. The application uses image recognition (OCR for documents, scene understanding for objects) combined with text-to-speech to provide spoken descriptions of visual content.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight router)
- **Styling**: Tailwind CSS v4 with shadcn/ui components (New York style)
- **State Management**: TanStack React Query for server state
- **Animations**: Framer Motion for UI transitions
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints under `/api/*`
- **AI Integration**: OpenAI API (via Replit AI Integrations) for image analysis and chat

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts`
- **Tables**: 
  - `users` - User accounts with username/password
  - `conversations` - Chat session metadata
  - `messages` - Individual messages within conversations

### Key Application Flow
1. User activates voice command or selects mode (document/scene)
2. Camera captures image via browser MediaRecorder API
3. Image sent to `/api/analyze-image` endpoint
4. OpenAI GPT-4o Vision processes image with mode-specific prompts
5. Result returned and spoken via browser TTS

### Audio Processing
- **Client-side**: AudioWorklet-based streaming playback, WebM/Opus recording
- **Server-side**: FFmpeg conversion (WebM to WAV), OpenAI speech APIs
- Located in `client/replit_integrations/audio/` and `server/replit_integrations/audio/`

### Project Structure
```
client/           # React frontend
  src/
    pages/        # Route components (home, camera-view, result, mode-select)
    components/   # UI components (layout, microphone-button, camera-overlay)
    lib/          # Utilities and query client
server/           # Express backend
  routes.ts       # API route definitions
  db.ts           # Database connection
  replit_integrations/  # Pre-built AI integration modules
shared/           # Shared TypeScript types and database schema
```

## External Dependencies

### AI Services
- **OpenAI API**: Image analysis (GPT-4o Vision), text-to-speech, speech-to-text
- **Environment Variables**: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### Database
- **PostgreSQL**: Primary data store
- **Environment Variable**: `DATABASE_URL`
- **ORM**: Drizzle with drizzle-kit for migrations (`npm run db:push`)

### Browser APIs
- **MediaDevices**: Camera access for image capture
- **MediaRecorder**: Audio recording in WebM/Opus format
- **AudioWorklet**: Low-latency audio playback
- **SpeechSynthesis**: Browser-native text-to-speech

### Key NPM Packages
- `@tanstack/react-query` - Server state management
- `drizzle-orm` / `drizzle-zod` - Database ORM with Zod validation
- `openai` - OpenAI API client
- `framer-motion` - Animation library
- `wouter` - Lightweight routing