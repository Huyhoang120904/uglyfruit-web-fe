"use client";

import Link from "next/link";
import { ArrowRight, LogIn } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <BrandMark />
          <div className="min-w-0">
            <span className="block font-heading text-base font-extrabold leading-tight text-heading">
              UglyFruit Supply
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
              Nền tảng xoài chế biến B2B
            </span>
          </div>
        </Link>

        <nav
          aria-label="Điều hướng trang chủ"
          className="hidden items-center gap-6 text-sm font-semibold text-muted-foreground md:flex"
        >
          <a
            href="#ba-cong-van-hanh"
            className="transition-colors hover:text-heading"
          >
            3 Cổng vận hành
          </a>
          <a
            href="#phieu-phan-loai-so"
            className="transition-colors hover:text-heading"
          >
            Phiếu phân loại số
          </a>
          <a
            href="#pham-vi-thi-diem"
            className="transition-colors hover:text-heading"
          >
            Phạm vi thí điểm
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            className="min-h-11 gap-1.5 rounded-md border-border px-3.5 text-sm font-semibold text-heading hover:bg-accent-soft"
          >
            <Link href="/login">
              <LogIn className="size-4" aria-hidden="true" />
              <span>Đăng nhập</span>
            </Link>
          </Button>
          <Button
            asChild
            className="hidden min-h-11 gap-1.5 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-hover sm:inline-flex"
          >
            <Link href="/register">
              <span>Đăng ký</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
