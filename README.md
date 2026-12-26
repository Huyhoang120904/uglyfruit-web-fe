# UglyFruit Supply — Web Frontend (`uglyfruit-web-fe`)

Bàn điều hành B2B cho thu mua xoài công nghiệp, Phiếu phân loại số (Digital Grading Card), kiểm định QA và gom chuyến xe tải 2 tấn.

## Stack kỹ thuật

- **Next.js 16** (App Router, Cache Components + Partial Prefetching, TypeScript strict + `noUncheckedIndexedAccess`)
- **shadcn/ui v4** (Radix UI primitives + Tailwind CSS v4)
- **TanStack Query v5** (`isServer` `getQueryClient()`, `<HydrationBoundary>`, `lotKeys` factory)
- **Zustand v5** (SSR-safe `createStore` factory + React Context cô lập theo từng request bằng lazy `useState` — chỉ lưu UI state)
- **Zod v4 + React Hook Form** (validate đầu vào & parse hợp đồng API RFC 7807)
- **Lucide React** (bộ icon vector đồng nhất)

## Cài đặt & chạy cục bộ

```powershell
Copy-Item .env.example .env.local
pnpm install
pnpm dev
```

Mở [http://localhost:3000](http://localhost:3000). Nếu backend FastAPI chưa chạy tại `http://localhost:8000`, giao diện tự động hiển thị rõ nhãn **"Dữ liệu mô phỏng thí điểm · Chưa kết nối API"**.

## Biến môi trường

| Biến | Mặc định | Mô tả |
| --- | --- | --- |
| `NEXT_PUBLIC_API_ORIGIN` | `http://localhost:8000` | Origin máy chủ FastAPI cho endpoint `/health/ready` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Base URL cho API v1 (`/lots`, `/grading-cards`) |

## Kiểm tra chất lượng

```powershell
pnpm lint
pnpm typecheck
pnpm build
```

## CI/CD & Docker

- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): Chạy `pnpm lint`, `pnpm typecheck`, `pnpm build` (có cache pnpm & `.next/cache`), kiểm toán bảo mật `pnpm audit --prod --audit-level=high`, và kiểm tra build Docker standalone.
- **CD** ([`.github/workflows/cd.yml`](.github/workflows/cd.yml)):
  - Build và đẩy image standalone lên GHCR (`ghcr.io/<owner>/<repo>`) theo `sha-<short>`, `latest` (trên `main`), và semver tag `v*`.
  - Hỗ trợ deploy Vercel preview/production khi bật biến `vars.VERCEL_DEPLOY_ENABLED=true` và cấu hình `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- **Dependabot** ([`.github/dependabot.yml`](.github/dependabot.yml)): Cập nhật định kỳ hàng tuần cho `npm` (`pnpm`), `docker`, và `github-actions`.

Chạy thử image standalone cục bộ:

```powershell
docker build -t uglyfruit-web-fe:local `
  --build-arg NEXT_PUBLIC_API_ORIGIN=http://localhost:8000 `
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1 .
docker run --rm -p 3000:3000 uglyfruit-web-fe:local
```

> Lưu ý: `next.config.ts` chỉ bật `output: "standalone"` khi `NEXT_OUTPUT=standalone` để tương thích cả Vercel lẫn Docker VPS.

## Cấu trúc thư mục

```text
src/
├── app/
│   ├── (ops)/           # Nhóm route bàn điều hành + SSR HydrationBoundary
│   ├── globals.css      # Token Tailwind CSS v4 & quy chuẩn truy cập
│   ├── layout.tsx       # Font tiếng Việt (Be Vietnam Pro, Source Sans 3, JetBrains Mono)
│   └── providers.tsx    # QueryClient, OpsUIStore, Tooltip, Sonner Toaster
├── components/
│   ├── ops-shell.tsx    # Sidebar thu gọn, topbar kiểm tra API & chuyển vai trò
│   └── ui/              # Primitives nguyên bản từ shadcn/ui
├── features/
│   ├── health/          # GET /health/ready
│   └── lots/            # Schema Zod, API client, Demo fallback, Hooks & UI components
├── lib/                 # env, query-client, api-client (RFC 7807), format vi-VN
└── store/               # Zustand v5 SSR-safe store factory & Provider
```
