# Alethia Frontend Architecture

## Feature-Sliced Directory Structure

```
alethia-frontend/
│
├── src/
│   ├── features/
│   │   ├── authentication/   # Register, Login, MFA, Password Reset
│   │   ├── organizations/    # Organization switcher & management
│   │   ├── applications/     # Client app registration & credentials UI
│   │   ├── members/          # Member roles & invites
│   │   ├── sessions/         # Active sessions & revocation
│   │   ├── security/         # Security audit & lockout views
│   │   ├── providers/        # Social OAuth / enterprise SSO configs
│   │   └── settings/         # User profile & credentials
│   │
│   ├── components/           # Shared atomic components (Button, Input, Alert)
│   ├── layouts/              # AuthLayout, DashboardLayout
│   ├── pages/                # Top-level route pages
│   ├── services/             # HTTP apiClient with correlation tracing
│   ├── hooks/                # Custom React hooks
│   ├── stores/               # Client state stores
│   ├── router/               # React Router configuration
│   ├── lib/                  # Utilities
│   └── main.tsx              # App entry point
│
├── tests/                    # Testing Library tests
├── Dockerfile
├── package.json
└── README.md
```

## Contract Synchronization

The frontend consumes contracts owned and exposed by `alethia-backend` via documented OpenAPI specifications. The frontend never manually invents alternative API contracts.

