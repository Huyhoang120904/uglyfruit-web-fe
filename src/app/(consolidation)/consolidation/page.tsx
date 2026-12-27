import type { Metadata } from "next";
import { ConsolidationWorkbench } from "@/app/(consolidation)/consolidation/_components/consolidation-workbench";

export const metadata: Metadata = {
  title: "Tự Gom Chuyến · VietMap",
  description:
    "Trung tâm điều phối và tự động gom chuyến vận tải 2T trên nền bản đồ VietMap: ràng buộc 3 điểm lấy, trần 84 sọt chín mềm, chia cước minh bạch theo tỷ trọng lô.",
};

export default function ConsolidationPage() {
  return <ConsolidationWorkbench />;
}
