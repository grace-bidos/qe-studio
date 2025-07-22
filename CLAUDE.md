# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

QE Studio is a T3 Stack application for molecular visualization and editing with the following core features:
- 3D molecular visualization using multiple viewer libraries (NGL, Molstar, 3Dmol)
- Atomic coordinate editing with XYZ format support
- Authentication system with user approval workflow
- Demo mode with password protection

## Development Commands

```bash
# Development
npm run dev           # Start development server with Turbo (use & for background)
npm run build         # Build for production
npm run start         # Start production server

# Database
npm run db:generate   # Generate Prisma migrations
npm run db:migrate    # Deploy migrations
npm run db:push       # Push schema changes (development)
npm run db:studio     # Open Prisma Studio

# Testing
npm run test          # Run unit tests with Vitest
npm run test:ui       # Run tests with UI
npm run test:e2e      # Run E2E tests with Playwright

# Code Quality
npm run lint          # Run ESLint
npm run typecheck     # Run TypeScript type checking
```

## Architecture & Code Structure

### Directory Structure
- `/src/app/` - Next.js App Router pages and layouts
- `/src/app/_components/` - Client components (molecular editors, viewers)
- `/src/server/api/` - tRPC routers and server logic
- `/src/server/auth/` - NextAuth configuration
- `/src/lib/` - Shared utilities (atom-types.ts for molecular data)
- `/src/env.js` - Type-safe environment variables

### Key Patterns

1. **tRPC Procedures** (defined in `/src/server/api/trpc.ts`):
   - `publicProcedure` - No authentication required
   - `protectedProcedure` - Requires authentication
   - `adminProcedure` - Requires admin role (check email: tadashi240312@gmail.com)

2. **Authentication Flow**:
   - NextAuth with email/password and Discord OAuth
   - User approval system - new users need admin approval via `/admin` dashboard
   - Demo mode with middleware protection (requires DEMO_PASSWORD)

3. **Molecular Data Handling** (`/src/lib/atom-types.ts`):
   - `Atom` interface for atomic coordinates
   - `AtomUtils` class for XYZ format conversion
   - Distance calculation utilities

4. **Component Architecture**:
   - Server components by default
   - Client components with `"use client"` directive
   - Dynamic imports for heavy 3D visualization libraries

## Environment Variables

Required environment variables:
```env
# Database
DATABASE_URL="postgresql://..."

# Authentication
AUTH_SECRET="..."
AUTH_DISCORD_ID="..."
AUTH_DISCORD_SECRET="..."

# Demo Mode
DEMO_PASSWORD="..."
DEMO_SESSION_TOKEN="..."
```

## Testing Approach

Follow TDD (Test-Driven Development) as per t-wada's teachings:
1. Write failing tests first
2. Implement minimal code to pass tests
3. Refactor while keeping tests green

Test files locations:
- Unit tests: Adjacent to components in `__tests__/` directories
- E2E tests: `/e2e-tests/` directory
- Integration tests: `/tests/` directory (Python scripts)

## Language Capabilities

- 日本語で回答すること - Respond in Japanese when requested
- Default language is English unless specified

## Development Guidelines

1. **T3 Stack Best Practices**:
   - Maintain type safety throughout the stack
   - Use tRPC for all API calls
   - Follow Prisma schema conventions
   - Keep server/client code properly separated

2. **Command Execution**:
   - For foreground processes (dev server, etc.), append `&` to run in background
   - Example: `npm run dev &`

3. **Authentication & Authorization**:
   - Admin email: tadashi240312@gmail.com
   - Admin dashboard: `/admin` route
   - Check user approval status before granting access
   - Demo mode bypasses user authentication but requires password

4. **Database Operations**:
   - Always generate and deploy migrations for schema changes
   - Use Prisma Studio for data inspection during development
   - Follow Row Level Security best practices for production

5. **3D Visualization Components**:
   - Multiple viewer options available (NGL, Molstar, 3Dmol)
   - Use dynamic imports to reduce initial bundle size
   - Support XYZ format for molecular data

## Deployment Notes

- Production deployment uses Vercel + Supabase
- Database migrations must be deployed separately
- Environment variables must be set in Vercel dashboard
- Demo password protection is applied via middleware