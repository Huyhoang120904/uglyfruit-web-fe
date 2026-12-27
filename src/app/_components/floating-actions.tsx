"use client";

import { ArrowUp, UserRoundPlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RegistrationLinks } from "./registration-links";

export function FloatingActions() {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const bounds = [document.querySelector(".freight-hero"), document.getElementById("tham-gia"), document.querySelector(".market-footer")];
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setShow(!visible.size);
      if (visible.size) setOpen(false);
    });
    bounds.forEach(node => { if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!panel.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  if (!show) return null;
  return (
    <div className="floating-actions" ref={panel}
      onBlur={event => { if (!panel.current?.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={event => {
        if (event.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}>
      <button type="button" ref={trigger} aria-label="Đăng ký theo vai trò" aria-expanded={open}
        aria-controls="signup-links" onClick={() => setOpen(!open)}>
        {open ? <X size={21} /> : <UserRoundPlus size={21} />}
      </button>
      <div id="signup-links" hidden={!open}>
        <strong>Đăng ký tài khoản</strong>
        <RegistrationLinks />
      </div>
      <a href="#main-content" aria-label="Về đầu trang"><ArrowUp size={21} /></a>
    </div>
  );
}
