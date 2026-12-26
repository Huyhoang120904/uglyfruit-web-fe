"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  Sprout,
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsContents,
  TabsList,
  TabsTrigger,
} from "@/components/animate-ui/components/radix/tabs";
import { Button } from "@/components/ui/button";

const PORTALS = [
  {
    id: "grower",
    label: "Nhà vườn / HTX",
    title: "Khai báo lô đầu vào an toàn ngay cả khi sóng yếu",
    description:
      "Dành cho hợp tác xã và vườn xoài tại Đồng Nai, Tiền Giang: nhập nhanh giống xoài, số sọt nhựa, khối lượng khai báo và theo dõi tiến độ kiểm định QA minh bạch.",
    route: "/grower",
    demoEmail: "grower@uglyfruit.vn",
    roleName: "Nhà vườn / HTX",
    Icon: Sprout,
    capabilities: [
      "Tạo lô đầu vào gắn khóa chống trùng draft_id (UUID idempotent)",
      "Theo dõi trạng thái Phiếu phân loại số từ nháp tới ký duyệt SHA-256",
      "Xem rõ khối lượng đã giữ chỗ và khối lượng còn khả dụng theo từng lô",
    ],
    metrics: [
      { label: "Giống thí điểm", value: "Xoài Keo & Đài Loan" },
      { label: "Vùng thu gom", value: "Đồng Nai · Tiền Giang" },
      { label: "Đảm bảo không trùng", value: "draft_id UUID" },
    ],
  },
  {
    id: "factory",
    label: "Nhà máy chế biến",
    title: "Đối chiếu spec theo phiên bản và giữ chỗ kg tức thời",
    description:
      "Dành cho bộ phận thu mua của xưởng Puree, Nước ép và Sấy dẻo: lọc đúng những lô đạt ngưỡng °Brix và độ cứng, giữ chỗ kg chống bán trùng bằng khóa giao dịch PostgreSQL.",
    route: "/factory",
    demoEmail: "factory@uglyfruit.vn",
    roleName: "Nhà máy chế biến",
    Icon: Factory,
    capabilities: [
      "Bộ lọc tiêu chuẩn dây chuyền (Puree / Nước ép / Sấy dẻo) trực quan",
      "Chỉ giữ chỗ từ khối lượng khả dụng với khoá SELECT ... FOR UPDATE",
      "Phân biệt rõ lô Đạt chuẩn, Chờ đo độ cứng và Thiếu mẫu Wilson",
    ],
    metrics: [
      { label: "Chuẩn Puree", value: "≥ 12,5 °Brix" },
      { label: "Chuẩn Nước ép", value: "≥ 12,0 °Brix" },
      { label: "Chuẩn Sấy dẻo", value: "≥ 13,5 °Brix · cứng" },
    ],
  },
  {
    id: "qa",
    label: "Kiểm định QA/QC",
    title: "Cold-Chain Wholesale QC Console & ký duyệt SHA-256",
    description:
      "Bàn làm việc chính cho kỹ sư kiểm định QA và điều phối gom chuyến 2 tấn: đánh giá ma trận 3 xưởng, theo dõi cửa sổ độ tươi 36 giờ, lập bản nháp và niêm phong phiếu không thể sửa lùi.",
    route: "/qa",
    demoEmail: "qa@uglyfruit.vn",
    roleName: "Kiểm định QA/QC",
    Icon: ClipboardCheck,
    capabilities: [
      "Ma trận tương thích 3 xưởng đặt cạnh thanh đếm ngược độ tươi 36 giờ",
      "Quản lý lịch sử phiên bản phiếu append-only (r1 bị thay thế khi ký r2)",
      "Niêm phong toàn vẹn SHA-256 kèm cảnh báo lực mẫu Wilson n ≥ 48",
    ],
    metrics: [
      { label: "Cỡ mẫu khuyến nghị", value: "n ≥ 48 quả / lô" },
      { label: "Cửa sổ độ tươi", value: "≤ 36 giờ (11,5°C)" },
      { label: "Toàn vẹn dữ liệu", value: "SHA-256 immutable" },
    ],
  },
] as const;

export function PortalShowcase() {
  return (
    <section
      id="ba-cong-van-hanh"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18"
    >
      <div className="max-w-3xl">
        <h2 className="font-heading text-2xl font-extrabold tracking-[-0.02em] text-heading sm:text-3xl">
          Ba cổng vận hành chuyên biệt trên một kiến trúc dữ liệu duy nhất
        </h2>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Mỗi vai trò nhìn đúng công việc của mình mà không cần rời khỏi cùng
          một nguồn dữ liệu lô hàng, độ ngọt °Brix và niêm phong SHA-256.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0.92, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mt-8"
      >
        <Tabs defaultValue="qa" className="w-full gap-5">
          <TabsList className="grid h-auto w-full grid-cols-1 gap-1 rounded-lg border border-border bg-card p-1.5 sm:inline-flex sm:w-fit sm:grid-cols-3">
            {PORTALS.map((portal) => {
              const Icon = portal.Icon;
              return (
                <TabsTrigger
                  key={portal.id}
                  value={portal.id}
                  className="min-h-11 gap-2 rounded-md px-4 py-2 text-sm font-bold text-muted-foreground data-[state=active]:bg-sidebar data-[state=active]:text-white"
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{portal.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContents className="rounded-lg border border-border bg-card">
            {PORTALS.map((portal) => {
              const Icon = portal.Icon;
              return (
                <TabsContent
                  key={portal.id}
                  value={portal.id}
                  initial={false}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-12 lg:p-8"
                >
                  <div className="space-y-5 lg:col-span-7">
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-accent-soft text-primary">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-heading text-xl font-extrabold text-heading sm:text-2xl">
                        {portal.title}
                      </h3>
                    </div>

                    <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {portal.description}
                    </p>

                    <ul className="space-y-2.5">
                      {portal.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-2.5 text-sm text-foreground"
                        >
                          <CheckCircle2
                            className="mt-0.5 size-4 shrink-0 text-status-ok"
                            aria-hidden="true"
                          />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Button
                        asChild
                        className="min-h-11 gap-2 rounded-md bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
                      >
                        <Link href={portal.route}>
                          <span>Mở {portal.label}</span>
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="min-h-11 rounded-md border-border px-4 font-mono text-xs font-semibold text-heading"
                      >
                        <Link href={`/login?next=${encodeURIComponent(portal.route)}&email=${encodeURIComponent(portal.demoEmail)}`}>
                          Thử bằng {portal.demoEmail}
                        </Link>
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-4 rounded-lg border border-border-subtle bg-surface-subtle p-5 lg:col-span-5">
                    <div>
                      <p className="font-heading text-sm font-bold text-heading">
                        Thông số vận hành chính
                      </p>
                      <dl className="mt-4 divide-y divide-border-subtle">
                        {portal.metrics.map((m) => (
                          <div
                            key={m.label}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <dt className="text-xs font-medium text-muted-foreground">
                              {m.label}
                            </dt>
                            <dd className="font-mono text-xs font-bold text-heading tabular-nums">
                              {m.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Tài khoản demo mật khẩu{" "}
                      <span className="font-mono font-bold text-foreground">
                        UglyFruit@2027
                      </span>{" "}
                      (cô lập hoàn toàn qua HttpOnly cookie BFF).
                    </p>
                  </div>
                </TabsContent>
              );
            })}
          </TabsContents>
        </Tabs>
      </motion.div>
    </section>
  );
}
