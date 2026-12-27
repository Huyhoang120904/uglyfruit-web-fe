"use client";

import { useEffect, useRef } from "react";
import { Cookie } from "lucide-react";

const key = "uglyfruit.cookie-notice.v1";

export function CookieNotice() {
  const notice = useRef<HTMLElement>(null);
  useEffect(() => {
    const sync = () => {
      if (!notice.current) return;
      try {
        notice.current.hidden = localStorage.getItem(key) === "accepted";
      } catch {
        notice.current.hidden = false;
      }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function accept() {
    try {
      localStorage.setItem(key, "accepted");
    } catch {
      // Storage may be unavailable in private browsing.
    }
    if (notice.current) notice.current.hidden = true;
  }

  return (
    <aside hidden ref={notice} className="cookie-notice" aria-label="Thông báo cookie">
      <Cookie size={24} aria-hidden="true" />
      <p>UglyFruit dùng cookie cần thiết để duy trì phiên đăng nhập của bạn.</p>
      <button type="button" onClick={accept}>Đồng ý</button>
    </aside>
  );
}
