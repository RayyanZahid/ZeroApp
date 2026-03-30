# Phase Discussion: M4.P14 — Production Transition

## Phase Goal
Ensure the entire ZeroApp (including all M4 additions — D3 visualizations, viz-utils, sunburst, treemap, toggle, cockpit integration) builds cleanly for production, runs correctly in Docker, validates required environment variables at startup with clear error messages, contains no development-only code in the production bundle, and has all API proxy routes functioning in production mode.

This is a hardening/validation phase — it produces no new features but ensures everything built in M4 (and prior) is production-ready.

## Scope Boundary
- **In scope:**
  - `npm run build` succeeds without errors (Next.js production build)
  - `docker build` completes successfully (frontend Dockerfile)
  - Backend Docker build also completes (backend/Dockerfile)
  - `docker compose up` works end-to-end (frontend + backend)
  - Environment variable validation on startup: missing required vars produce clear, actionable error messages instead of silent failures or cryptic stack traces
  - Audit for development-only code (console.logs, dev-only imports, test stubs) in production bundle
  - All `/api/mojo/*` proxy routes work in production mode (standalone Next.js output)
  - Other API routes (`/api/classify`, `/api/generate`, `/api/augment`, `/api/cache`) work in production mode

- **Out of scope:**
  - New features or UI changes
  - CI/CD pipeline setup
  - Performance optimization / load testing
  - SSL/TLS configuration
  - Domain/DNS setup
  - Backend Python/FastAPI code changes (unless needed for Docker build fix)
  - Modifying any M4 visualization components (P11-P13 outputs)

## Key Decisions
| Decision | Options Considered | Resolution | Rationale |
|----------|-------------------|------------|-----------|
| Where to place env validation | (a) Instrumentation hook (`instrumentation.ts`), (b) Shared lib module imported by API routes, (c) Custom server entry point | Recommend Next.js `instrumentation.ts` (runs once on server startup) or a shared `src/lib/env.ts` validated at module load | Next.js instrumentation hook is the idiomatic way; a shared lib is simpler and more portable |
| Which env vars are "required" | All vars vs only critical runtime vars | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `ENCLIVIA_BACKEND_URL`, `ENCLIVIA_API_KEY` are required; `AWS_REGION`, model overrides, `OPENAI_API_KEY` have defaults or are optional | Currently `claude.ts` uses `!` (non-null assertion) on AWS keys — will crash with unhelpful error if missing. Backend URL defaults to localhost which is wrong in Docker. |
| How to check for dev-only code | Manual audit vs bundle analysis tool | Manual audit + `next build` analyzer output | The codebase is small (~1 console.log found); manual is sufficient |
| Standalone output validation | Test by running `node server.js` directly vs Docker only | Both — test standalone locally AND in Docker | Catches different classes of issues (missing files in standalone vs Docker layer problems) |

## Unknowns Resolved
| Unknown | Resolution | Confidence |
|---------|------------|------------|
| Does `npm run build` currently succeed? | Unknown — must be tested. D3 imports and new components from P11-P13 could introduce type errors or missing dependencies at build time. | Medium |
| Does Docker build currently succeed? | Unknown — the Dockerfile exists and uses `standalone` output, but hasn't been validated with M4 additions (D3, new components). | Medium |
| Do API proxy routes work in standalone mode? | Likely yes — they use standard Next.js API routes with `backendFetch()`. But standalone mode bundles differently; dynamic routes (`[id]`) need verification. | Medium |
| Is there dev-only code in the bundle? | Only 1 `console.log` found (in `src/app/api/classify/route.ts`). No `NEXT_PUBLIC_` env vars. No conditional dev-only imports detected. | High |
| Does `ENCLIVIA_BACKEND_URL` resolve correctly in Docker? | In `docker-compose.yml` it's set to `http://backend:8000` — correct for Docker networking. The default in code is `http://localhost:8000` which would fail in Docker if env var is missing. This is exactly the kind of thing env validation should catch. | High |
| Are there any D3-related SSR issues? | Possible — D3 accesses `document` for DOM operations. The viz components use `useRef`+`useEffect` (client-only), so SSR should skip D3 code. But if any D3 import triggers server-side evaluation, it could fail. Needs build verification. | Medium |
| Is `public/` directory handling correct in Dockerfile? | The Dockerfile has `RUN mkdir -p public` before build, and copies `.next/standalone` + `.next/static`. If there are actual public assets, they may be missing. Current `next.config.ts` is minimal (just `output: "standalone"`). | Medium |

## Dependency Status
| Dependency | Type | Status | Notes |
|------------|------|--------|-------|
| M4.P13 (Sunburst + Toggle + Integration) | BLOCKED_BY_PHASE | **Likely complete** — `ContextSunburst.tsx`, `ContextVizToggle.tsx` exist and are referenced in `EncliviaCockpit.tsx`. P13 DISCUSS_OUTPUT exists but no PLAN/EXECUTE artifacts in the phase directory. | Components are present in src; phase artifacts may be tracked elsewhere. Functional dependency is satisfied. |
| M4.P11 (viz-utils + D3 setup) | Transitive | **Complete** | `viz-utils.ts` exists, D3 v7 + @types/d3 installed in package.json |
| M4.P12 (ContextTreemap) | Transitive | **Complete** | `ContextTreemap.tsx` exists per P13 discussion |
| Dockerfile | REQUIRES_ARTIFACT | **Available** | Multi-stage build using node:22-alpine, standalone output. Exists and is structured correctly. |
| docker-compose.yml | REQUIRES_ARTIFACT | **Available** | Frontend + backend services with health checks. Production overlay also available. |
| .env.example | REQUIRES_ARTIFACT | **Available** | Documents all required env vars for both frontend and backend. |

## Risks
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Build fails due to TypeScript errors in new M4 components | Medium | High | Run `npm run build` early; fix any type errors. D3 types can be tricky. |
| D3 imports cause SSR/Node.js errors during build | Low-Medium | High | D3 v7 is ESM-compatible but some sub-modules touch DOM APIs. Ensure all D3 usage is inside `useEffect` (client-only). May need dynamic imports with `{ ssr: false }` for viz components. |
| Standalone output missing files needed by API routes | Low | High | Test `node .next/standalone/server.js` locally before Docker. Check that all API route files are included in standalone bundle. |
| Docker build fails due to npm dependency issues (native modules, memory) | Low | Medium | Alpine image may need additional build tools. The current Dockerfile uses `npm ci` which is deterministic. |
| Env validation too aggressive — blocks startup for optional vars | Low | Medium | Clearly separate required vs optional vars. Only fail on truly required ones. |
| Proxy routes to backend fail because Docker networking not configured | Low | High | Already handled in docker-compose.yml (`ENCLIVIA_BACKEND_URL=http://backend:8000`). Env validation will catch missing config. |
| `public/` directory assets missing in production Docker image | Medium | Low | Dockerfile creates empty `public/` but doesn't copy it to runner stage. If public assets exist, they'll be missing. Need to verify and fix COPY instruction if needed. |

## Context Summary for Planning

**This phase is a validation and hardening pass.** No new features are built — the goal is to ensure everything from M4 (and the full app) works in production. The five concrete requirements are: (1) `npm run build` passes, (2) Docker build succeeds, (3) env vars are validated at startup with clear errors, (4) no dev-only code in production, (5) all API proxy routes work in production mode.

**Current state of production infrastructure:** The project already has a working multi-stage Dockerfile (node:22-alpine, standalone output), docker-compose with frontend+backend services, and production overlay (`docker-compose.prod.yml`). The `next.config.ts` is configured for standalone output. Environment variables are consumed in `src/lib/claude.ts` (AWS credentials with `!` assertions — will crash unhelpfully if missing) and `src/lib/backend.ts` (backend URL/API key with silent defaults). There is no env validation anywhere — this is the main gap to fill.

**Key areas the plan agent should address:** (a) Run `npm run build` and fix any errors (likely D3/TypeScript related from P11-P13 additions). (b) Add an env validation module (`src/lib/env.ts` or `instrumentation.ts`) that checks `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `ENCLIVIA_BACKEND_URL`, and `ENCLIVIA_API_KEY` on startup and throws clear errors. (c) Audit and remove the one known `console.log` in classify route and any other dev artifacts. (d) Build and run the Docker image, verifying that the standalone server starts and all `/api/mojo/*` routes (including dynamic `[id]` segments) respond correctly when the backend is reachable. (e) Verify the `public/` directory COPY in the Dockerfile is correct. The Dockerfile currently doesn't copy `public/` to the runner stage — this may need fixing if there are static assets.
