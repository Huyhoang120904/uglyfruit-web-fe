"use client";
import { useMotionPreference } from "./use-motion-preference";

import { Orchard } from "./orchard";
import { FreightTruck } from "./freight-truck";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";

const stages = [
  ["Nhận lô", "Nhận xoài tại nhà vườn", "Nhà vườn hoặc HTX gửi ảnh và phiếu nháp cho xưởng. AI/CV hỗ trợ đánh giá sơ bộ. Nhân viên kiểm soát chất lượng của xưởng xem và duyệt phiếu từ xa."],
  ["Ghép hàng", "Đón thêm lô cùng tuyến", "Xe ghé thêm vựa nếu xoài cùng về một xưởng và kịp giờ nhận. Nhà xe tính cả trọng lượng sọt và xem xoài đã chín đến đâu để xếp hàng tránh dập."],
  ["Giao hàng", "Giao hàng tại xưởng", "Xưởng đối chiếu từng lô với phiếu đã duyệt rồi nhận hoặc từ chối cả lô. Mỗi vựa trả nhà xe phần cước đã thống nhất trước khi đi."],
];

export function RouteSection() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useMotionPreference();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const travel = useTransform(scrollYProgress, [0, .1, .44, .56, .9, 1], [0, 0, .5, .5, 1, 1]);
  const x = useTransform(travel, [0, 1], [100, 580]);
  const loading = useTransform(scrollYProgress, [.4, .53], [-48, 0]);
  const opacity = useTransform(scrollYProgress, [.4, .47], [0, 1]);
  const split = useTransform(scrollYProgress, [.6, .85], [0, 1]);

  return (
    <section id="quy-trinh" className="route-band journey" ref={ref}>
      <div className="journey-visual">
        <h2><span className="type-mask"><span>Từ lúc hái</span></span> <span className="type-mask"><span><em>đến khi giao.</em></span></span></h2>
        <svg viewBox="0 0 680 402" role="img" aria-label="Xe nhận xoài từ nhà vườn, ghé điểm gom rồi giao đến xưởng chế biến">
          <Orchard travel={travel} reduced={!!reduced} />
          <g transform="translate(0 116)">
          <path d="M100 150H580" stroke="#88aa96" strokeWidth="2" strokeDasharray="5 7" />
          <motion.path d="M100 150H580" stroke="#ffca65" strokeWidth="4" style={{ pathLength: reduced ? 1 : travel }} />
          {["Nhà vườn", "Điểm gom", "Xưởng chế biến"].map((name, i) => (
            <g key={name} transform={`translate(${100 + 240*i} 150)`}>
              <circle r="8" fill="#1d3025" stroke="#ffca65" strokeWidth="3" />
              <text y="42" textAnchor="middle" fill="white" fontWeight="600" fontSize="24">{name}</text>
            </g>
          ))}
          <motion.g style={{ x: reduced ? 580 : x }}>
            <FreightTruck travel={travel} loading={loading} opacity={opacity} reduced={!!reduced} />
          </motion.g>
          <motion.g style={reduced ? undefined : { opacity: split }}>
            <text x="340" y="254" fill="#efb84c" fontSize="23" textAnchor="middle">Cước vựa A　 +　 Cước vựa B　 =　 Cước chuyến</text>
          </motion.g>
          </g>
        </svg>
      </div>
      <div className="journey-text">
        {stages.map(([label, title, copy], i) => (
          <article key={label} id={i === 1 ? "ghep-chuyen" : undefined}>
            <p className="eyebrow">0{i+1} / {label}</p>
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
