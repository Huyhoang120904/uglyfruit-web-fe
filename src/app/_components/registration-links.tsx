import Link from "next/link";
import { ArrowUpRight, Factory, Sprout } from "lucide-react";

export const roles = [
  { value: "grower", label: "Nhà vườn / HTX", Icon: Sprout },
  { value: "factory_buyer", label: "Xưởng chế biến", Icon: Factory },
] as const;

export function RegistrationLinks({ descriptions = false }: { descriptions?: boolean }) {
  return (
    <div className="registration-links">
      {roles.map(({ value, label, Icon }) => (
        <Link key={value} href={`/register?role=${value}`} aria-label={`Đăng ký cho ${label}`}>
          <Icon size={21} aria-hidden="true" />
          <span>{label}
            {descriptions && <small>{value === "grower" ? "Báo lô xoài cần gửi" : "Chọn lô và hẹn giờ nhận"}</small>}
            {descriptions && <b>Đăng ký ngay</b>}
          </span>
          <ArrowUpRight size={19} aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}
