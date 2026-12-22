# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

- `api/` — NestJS 11 backend (TypeScript). It is its own git repository (`api/.git`); the `resto-bar/` root is not under version control.

There is currently no frontend or other package.

## Commands (run from `api/`)

```bash
npm install
npm run start:dev        # watch mode; listens on $PORT or 3000
npm run build            # nest build -> dist/ (outDir is wiped on each build)
npm run start:prod       # node dist/main
npm run lint             # eslint with --fix over src/apps/libs/test
npm run format           # prettier on src/ and test/

npm test                                  # unit tests: src/**/*.spec.ts (jest rootDir = src)
npx jest src/app.controller.spec.ts       # single unit test file
npx jest -t "should return"               # tests matching a name
npm run test:e2e                          # test/**/*.e2e-spec.ts via test/jest-e2e.json
npm run test:cov                          # coverage -> api/coverage/
```

## Architecture and state

The project is a fresh Nest CLI scaffold: `src/main.ts` bootstraps `AppModule`, which only wires the sample `AppController`/`AppService` (`GET /` → "Hello World!").

Dependencies for the intended stack are installed but **not yet wired up** anywhere in `src/`:
- `@nestjs/typeorm` + `typeorm` + `pg` — PostgreSQL persistence
- `@nestjs/config` + `joi` + `dotenv` — env config with schema validation
- `class-validator` + `class-transformer` — DTO validation (needs a global `ValidationPipe` in `main.ts`)
- `@nestjs/swagger` — OpenAPI docs (needs `SwaggerModule` setup in `main.ts`)

When adding features, follow standard Nest module structure (one module per domain with controller/service/entities/DTOs, registered in `AppModule`); `nest generate resource <name>` scaffolds this.

## Conventions

- Prettier: single quotes, trailing commas. ESLint uses `typescript-eslint` `recommendedTypeChecked` with `no-explicit-any` off and `no-floating-promises` / `no-unsafe-argument` as warnings.
- TypeScript: `module`/`moduleResolution` are `nodenext`; `strictNullChecks` is on but `noImplicitAny` is off. Decorator metadata is enabled (required by Nest DI and TypeORM).
