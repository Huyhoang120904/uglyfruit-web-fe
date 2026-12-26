import type { Metadata } from "next";
import { QAWorkbench } from "@/app/(portal)/qa/_components/qa-workbench";

export const metadata: Metadata = {
  title: "Cổng Kiểm định QA/QC",
};

export default function QAPage() {
  return <QAWorkbench />;
}
