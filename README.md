# Alethia Frontend

Modern React application providing the dashboard, developer integration portal, and hosted identity UI for the Alethia IAM platform.

## Tech Stack

- **Framework**: React 18 + Vite
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **Routing**: React Router
- **Icons**: Lucide React
- **Testing**: Vitest + Testing Library

## Security Model

The frontend strictly enforces security boundaries:

- Never contains database credentials, OAuth provider client secrets, application client secrets, JWT private keys, or signing keys.
- Dispatches all requests with correlation headers (`urc`, `unique-reference-code`, and `clientTimestamp`).

## Getting Started

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build production bundle
npm run build

# Run unit tests
npm test
```
