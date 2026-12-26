"use client";

import { motion } from "motion/react";
import { Cpu, Gauge, ShieldCheck } from "lucide-react";

const LAYERS = [
  {
    key: "ai_vision",
    title: "Ảnh ngoại quan AI Vision",
    desc: "Phân tích tỷ lệ sẹo vỏ khô, màu sắc và dấu hiệu thối nhũn để phân loại nhanh ngay tại bến gom sọt.",
    meta: "source_type: ai_vision",
    Icon: Cpu,
    tone: "bg-status-info-bg text-status-info border-status-info-border",
  },
  {
    key: "instrument",
    title: "Đo vật lý từ thiết bị chuẩn",
    desc: "Ghi nhận độ ngọt °Brix (ATAGO PAL-1) và độ cứng thịt quả (Penetrometer GY-4) tách biệt hoàn toàn khỏi cảm quan AI.",
    meta: "source_type: instrument",
    Icon: Gauge,
    tone: "bg-surface-subtle text-heading border-border",
  },
  {
    key: "qa",
    title: "Ký số QA & niêm phong SHA-256",
    desc: "Kiểm định viên xác nhận cỡ mẫu Wilson n ≥ 48 và ký bất biến; mọi chỉnh sửa sau đó tạo phiên bản mới thay vì ghi đè.",
    meta: "source_type: qa · append-only",
    Icon: ShieldCheck,
    tone: "bg-status-ok-bg text-status-ok border-status-ok-border",
  },
];

export function GradingMechanism() {
  return (
    <section
      id="phieu-phan-loai-so"
      className="border-y border-border bg-card py-14 lg:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="font-heading text-2xl font-extrabold tracking-[-0.02em] text-heading sm:text-3xl">
            Phiếu phân loại số minh bạch 3 lớp nguồn dữ liệu
          </h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Mọi chỉ số trên phiếu phân loại đều gắn nhãn nguồn gốc rõ ràng để
            xưởng chế biến không bao giờ nhầm lẫn giữa suy đoán AI và số đo
            thiết bị.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {LAYERS.map((layer, index) => {
            const Icon = layer.Icon;
            return (
              <motion.article
                key={layer.key}
                initial={{ opacity: 0.9, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.35,
                  delay: index * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex h-full flex-col justify-between gap-4 rounded-lg border border-border bg-surface-subtle p-5"
              >
                <div className="space-y-3">
                  <span
                    className={`inline-flex size-10 items-center justify-center rounded-md border ${layer.tone}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-heading text-lg font-bold text-heading">
                    {layer.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {layer.desc}
                  </p>
                </div>
                <p className="font-mono text-xs font-semibold text-heading">
                  {layer.meta}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
