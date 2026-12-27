"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

const sections = [
  ["doi-tac", "Đối tác"],
  ["quy-trinh", "Quy trình"],
  ["chia-cuoc", "Chia cước"],
  ["hoi-dap", "Hỏi đáp"],
  ["tham-gia", "Tham gia"],
];

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="market-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          document.getElementById("menu-toggle")?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="market-nav">
        <Link href="/" className="market-logo" onClick={() => setOpen(false)}>
          <BrandMark /> UglyFruit<span>Supply</span>
        </Link>
        <button id="menu-toggle" type="button" aria-label={open ? "Đóng menu" : "Mở menu"}
          aria-controls="market-links" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <nav id="market-links" aria-label="Điều hướng trang chủ" data-open={open}>
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} onPointerEnter={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--from", e.clientX < box.left + box.width / 2 ? "left" : "right");
            }} onClick={() => setOpen(false)}>{label}</a>
          ))}
          <Link href="/register" className="lg:hidden">Đăng ký</Link>
        </nav>
        <div className="market-account">
          <Link href="/login">Đăng nhập</Link>
          <Link href="/register" className="market-signup">Đăng ký <ArrowUpRight size={16}/></Link>
        </div>
      </div>
    </header>
  );
}
