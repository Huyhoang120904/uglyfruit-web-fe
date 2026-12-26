# UglyFruit Supply — Web Platform (`uglyfruit-web-fe`)

Nền tảng web B2B 3-trong-1 hợp nhất Trang chủ giới thiệu (`/`), Cổng Nhà vườn/HTX (`/grower`), Cổng Nhà máy chế biến (`/factory`), và Bàn kiểm định QA/QC (`/qa` — Cold-Chain Wholesale QC Console).

## Stack kỹ thuật

- **Next.js 16** (App Router, Cache Components + Partial Prefetching, `src/proxy.ts` route protection, strict TS + `noUncheckedIndexedAccess`)
- **shadcn/ui v4** + **Animate UI** (`motion`, `Tabs`, `CountingNumber`, `Dialog`, `Sheet`) bọc bởi `<MotionConfig reducedMotion="user">`
- **Native JS `fetch` Client** (`src/lib/fetch-client.ts`, không dùng axios) hỗ trợ RFC 7807 `ProblemDetail` & AbortController timeout
- **HttpOnly Cookie BFF Auth** (`/api/auth/{login,register,refresh,logout,me}` + `/api/backend/[...path]` tự động rotate JWT một lần khi `401`)
- **TanStack Query v5** (`isServer` `getQueryClient()`, `<HydrationBoundary>`) + **Zustand v5** (SSR-safe `createStore` + lazy `useState` Context, chỉ giữ UI state)
- **Zod v4 + React Hook Form**

## Tài khoản demo thí điểm (mật khẩu `UglyFruit@2027`)

| Email | Vai trò | Cổng mặc định | Quyền chính |
| --- | --- | --- | --- |
| `grower@uglyfruit.vn` | `grower` | `/grower` | Khai báo lô đầu vào (`draft_id` idempotent) |
| `factory@uglyfruit.vn` | `buyer` | `/factory` | Xem spec & giữ chỗ kg (`SELECT ... FOR UPDATE`) |
| `qa@uglyfruit.vn` | `qa_reviewer` | `/qa` | Lập phiếu nháp & ký số SHA-256 |
| `admin@uglyfruit.vn` | `admin` | `/qa` | Toàn quyền cả 3 cổng |

## Chạy cục bộ

```powershell
Copy-Item .env.example .env.local
pnpm install
pnpm dev
```

Mở [http://localhost:3000](http://localhost:3000). Đảm bảo backend FastAPI đang chạy tại `http://127.0.0.1:8000`.

## Cấu trúc thư mục (colocation theo route)

```text
src/
├── proxy.ts                      # Bảo vệ /grower, /factory, /qa & điều hướng auth
├── lib/                          # env, fetch-client (native fetch), auth-cookies, roles, lot-contract, query-client, format
├── store/                        # Zustand v5 UI-only store & SSR-safe provider
├── components/
│   ├── ui/                       # shadcn/ui primitives
│   ├── animate-ui/               # Animate UI components (tabs, counting-number, dialog, sheet)
│   └── ...                       # brand-mark, status-badges, lot-freshness
└── app/
    ├── _api.ts, _schemas.ts, _queries.ts, _components/   # Landing page `/`
    ├── api/
    │   ├── auth/                 # login, register, refresh, logout, me (HttpOnly cookies)
    │   └── backend/[...path]/    # Same-origin authenticated proxy -> FastAPI /api/v1/*
    ├── (auth)/
    │   ├── _api.ts, _schemas.ts, _queries.ts
    │   ├── login/                # Trang đăng nhập + nút điền nhanh tài khoản demo
    │   └── register/             # Trang đăng ký chọn vai trò
    ├── (portal)/
    │   ├── _components/portal-shell.tsx
    │   ├── grower/               # _api.ts, _schemas.ts, _queries.ts, _components/, page.tsx
    │   ├── factory/              # _api.ts, _schemas.ts, _queries.ts, _components/, page.tsx
    │   └── qa/                   # _api.ts, _schemas.ts, _queries.ts, _components/, page.tsx
    └── lots/page.tsx             # Redirect sang /qa
```

## Kiểm tra chất lượng

```powershell
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod --audit-level=high
```
