# Dimori Project Service 



A modern React application built with TypeScript, Vite, TailwindCSS, Radix UI, and Tanstack Query.

## ✨ Features

- ⚡️ **Vite** - Lightning fast HMR and build times
- ⚛️ **React 19** - Latest React features
- 🔷 **TypeScript** - Type safety and better DX
- 🎨 **TailwindCSS** - Utility-first CSS framework
- 🧩 **Radix UI** - Accessible, unstyled UI primitives
- 🔄 **Tanstack Query** - Powerful data synchronization
- 🗄️ **Supabase** - Open source Firebase alternative
- 🛠️ **tailwind-merge** - Merge Tailwind classes without conflicts
- 💅 **Prettier** - Code formatting with Tailwind plugin
- 📦 **pnpm** - Fast, disk space efficient package manager

---

## 🛠️ Technology Stack

### Core

- **React 19** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **pnpm** - Package manager

### Styling

- **TailwindCSS** - Utility-first CSS
- **PostCSS** - CSS processing
- **tailwind-merge** - Merge Tailwind classes
- **clsx** - Conditional class names

### UI Components

- **Radix UI** - Accessible primitives
  - Dialog
  - Dropdown Menu
  - Tabs
  - Select
  - Tooltip
  - Toast
  - Slot

### Data Fetching

- **Tanstack Query** - Server state management
- **Supabase** - Backend as a Service (BaaS)
  - PostgreSQL database
  - Authentication
  - Real-time subscriptions
  - Storage
  - Row Level Security

### Code Quality

- **ESLint** - Linting
- **Prettier** - Code formatting
- **TypeScript** - Type checking

---

## 📁 Project Structure

This is an **Nx monorepo** with the following structure:

```
Dimori/
├── apps/
│   ├── frontend/        # Main React application
│   └── backend/         # NestJS API server with Clerk auth & Supabase
├── packages/
│   └── shared-types/    # Shared TypeScript types
├── supabase/            # Supabase configuration
├── .env                 # ⚠️ SINGLE unified environment file (gitignored)
├── .env.template        # Template with all required variables
├── nx.json              # Nx workspace configuration
└── package.json         # Root workspace scripts
```

### Environment Configuration

**This monorepo uses a unified environment variable approach:**

- ✅ **Single `.env` file** at the root for all apps
- ✅ **Frontend (Vite)**: Reads from root via `envDir: '../../'`
- ✅ **Backend (NestJS)**: Reads from root via `envFilePath: '../../.env'`
- ✅ **NX**: Tracks `.env` as shared global input
- ❌ **Do NOT** create `.env` files in `apps/frontend/` or `apps/backend/`

---

## 🚀 Quick Start

### Prerequisites

Install these tools before starting:

- **Node.js v22+** - Required runtime version

  ```bash
  # Using nvm (recommended)
  nvm install 22
  nvm use 22

  # Or using fnm
  fnm install 22
  fnm use 22

  # Verify version
  node --version  # Should show v22.x.x
  ```

  _Note: The project includes `.nvmrc` and `.node-version` files for automatic version switching._

- **pnpm** - Fast package manager: `npm install -g pnpm`
- **Docker** - Required for local Supabase: [Install Docker](https://docs.docker.com/get-docker/)
- **Supabase CLI** - Database management:

  ```bash
  # macOS
  brew install supabase/tap/supabase

  # Or via npm
  npm install -g supabase
  ```

### Setup Steps


**1. Start Supabase (Important!)**

```bash
supabase start
```

This will:

- Start local PostgreSQL database on port 54322
- Start Supabase Studio on http://127.0.0.1:54323
- Apply all migrations from `supabase/migrations/`
- Output your local credentials (**keep this!**)

You'll see output like:

```
API URL: http://127.0.0.1:54321
anon key: eyJhbG...
service_role key: eyJhbG...
```

**2. Create `.env` File**

Copy the example environment file and fill in your values:

```bash
cp env.example .env
```

Or manually create a `.env` file in the project root with these values:

```bash
# Backend API
PORT=4000
FRONTEND_URL=http://localhost:3000

# Supabase (from supabase start output)
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_ANON_KEY=<paste anon key from supabase start>
SUPABASE_SERVICE_ROLE_KEY=<paste service_role key from supabase start>


# Frontend (VITE_* prefix required)
VITE_API_URL=http://localhost:4000
VITE_SUPABASE_URL=http://127.0.0.1:54321
```

**Important Notes**:

- The monorepo uses **ONE unified `.env` file at the root** - both apps read from it
- See `env.example` for all available variables
- Frontend vars MUST have `VITE_` prefix to be accessible
- Without the `.env` file, the backend will crash with error 500!

**4. Run the Application**

```bash
pnpm run dev:all
```

This starts:

- Frontend: http://localhost:3000
- Backend: http://localhost:4000
- Supabase Studio: http://127.0.0.1:54323

### Common Commands

```bash
# Development
pnpm run dev:all          # Run frontend + backend
pnpm run dev:frontend     # Frontend only
pnpm run dev:backend      # Backend only

# Supabase
pnpm run supabase:start   # Start local Supabase
pnpm run supabase:stop    # Stop local Supabase
pnpm run supabase:status  # Check status
pnpm run supabase:studio  # Open Studio UI
pnpm run supabase:reset   # Reset database (WARNING: destroys data)

# Build
pnpm run build:frontend   # Build frontend
pnpm run build:backend    # Build backend
```

### Database Migrations

All migrations are in `supabase/migrations/`:

- `000_create_users.sql` - User table for Clerk authentication
- `001_create_workspaces.sql` - Workspace and member tables
- `002_create_repositories.sql` - Repository and Git integration tables

**Create a new migration:**

```bash
supabase db diff -f migration_name
```

**Apply migrations manually:**

```bash
supabase db reset
```

### Troubleshooting

**Error 500: Cannot read properties of undefined**

- ✅ Make sure `.env` file exists in project root
- ✅ Verify all Supabase variables are set
- ✅ Run `supabase status` to check if Supabase is running

**Backend won't start:**

```bash
# Check if Supabase is running
supabase status

# If not, start it
supabase start

# Verify .env file exists
ls -la .env
```

**Port already in use:**

```bash
# Check what's using the port
lsof -i :54321

# Stop Supabase and restart
supabase stop
supabase start
```

### Deploying to Production

#### Database Setup (Supabase)

**1. Login to Supabase CLI**

```bash
supabase login
```

**2. Link Your Project**

```bash
supabase link --project-ref YOUR_PROJECT_REF
```

**3. Push Migrations**

```bash
supabase db push
```

⚠️ **Warning**: This modifies your production database. Review migrations first!

**4. Update Production `.env`**
Replace local Supabase credentials with production values from https://app.supabase.com (Project Settings → API)

#### Application Deployment

**🚀 Deploy to Render**

This project supports **single-service Docker deployment** that combines both frontend and backend in one container.

**Render Configuration:**

1. Create a Web Service on Render
2. Select Docker environment
3. Docker command: `--target combined --build-arg VITE_API_URL=http://localhost:4000
4. Port: `80`
5. Add required environment variables

**Required Environment Variables:**

```bash
NODE_ENV=production
VITE_API_URL=http://localhost:4000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key
FRONTEND_URL=https://your-app.onrender.com
```

**Test Locally:**

```bash
# Using the helper script (recommended)
./scripts/docker-dev.sh combined

# Or build and run manually
docker build --target combined \
  --build-arg VITE_API_URL=http://localhost:4000 \
  -t dimori:combined .
docker run -d -p 8080:80 --env-file .env dimori:combined

# Test
curl http://localhost:8080/health
curl http://localhost:8080/api/health
open http://localhost:8080
```

**Production Deployment:**

```bash
# Build and run combined service
./scripts/docker-prod.sh build combined
./scripts/docker-prod.sh up combined

# View logs
./scripts/docker-prod.sh logs combined

# Stop service
./scripts/docker-prod.sh down combined

# Or use docker-compose (separate containers)
./scripts/docker-prod.sh up separate
```

---

## 🎨 Component Examples

### Button Component

```tsx
import { Button } from '@frontend/components/Button';

function Example() {
  return (
    <>
      <Button variant="default">Default</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>

      <Button size="default">Default</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
      <Button size="icon">🎨</Button>
    </>
  );
}
```

### Dialog Component

```tsx
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@frontend/components/Dialog';
import { Button } from '@frontend/components/Button';

function Example() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Open Dialog</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogHeader>
        {/* Content */}
      </DialogContent>
    </Dialog>
  );
}
```

### Using Tanstack Query with Supabase

```tsx
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@frontend/lib/supabase';

function Example() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['instruments'],
    queryFn: async () => {
      const { data, error } = await supabase.from('instruments').select('*');
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return <div>{/* Render data */}</div>;
}
```

## 🎯 Best Practices

### File Organization

- Place reusable components in `src/components/`
- Create custom hooks in `src/hooks/`
- Keep utility functions in `src/lib/`
- Define types in `src/types/`
- Use providers for global state in `src/providers/`

### TypeScript

- Always define proper types/interfaces
- Avoid using `any` - use `unknown` if needed
- Use type inference where possible
- Export types that are used across files

### Styling

- Use the `cn()` utility for conditional classes
- Follow Tailwind CSS conventions
- Use CSS variables for theming (defined in `index.css`)
- Prefer composition over customization

### Components

- Keep components small and focused
- Use Radix UI primitives for accessibility
- Export components individually
- Use `forwardRef` for components that need refs

### Data Fetching

- Use Tanstack Query for server state
- Define query keys in constants
- Handle loading and error states
- Use proper TypeScript types for API responses

---

## 📚 Useful Resources

- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [TailwindCSS Documentation](https://tailwindcss.com/docs)
- [Radix UI Documentation](https://www.radix-ui.com/primitives)
- [Tanstack Query Documentation](https://tanstack.com/query/latest)
- [Supabase Documentation](https://supabase.com/docs)
- [Supabase React Guide](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs)
- [pnpm Documentation](https://pnpm.io/)

---

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

---

**Happy coding! 🚀**
