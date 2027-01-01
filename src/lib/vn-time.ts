// Ngày giờ nghiệp vụ theo Asia/Ho_Chi_Minh, không phụ thuộc múi giờ trình duyệt.
// Việt Nam không dùng giờ mùa hè nên độ lệch cố định +07:00.

const VN_OFFSET = "+07:00";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function toVnWallClock(epochMs: number): string {
  return new Date(epochMs + VN_OFFSET_MS).toISOString().slice(0, 16);
}

/** "YYYY-MM-DD" của hôm nay theo giờ Việt Nam. */
export function todayVn(): string {
  return toVnWallClock(Date.now()).slice(0, 10);
}

/** Ghép ngày "YYYY-MM-DD" và giờ "HH:MM" thành ISO 8601 có offset +07:00. */
export function vnIso(date: string, time: string): string {
  return `${date}T${time.slice(0, 5)}:00${VN_OFFSET}`;
}

/** Giá trị cho input datetime-local ("YYYY-MM-DDTHH:mm", giờ Việt Nam). */
export function isoToVnInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const epochMs = Date.parse(iso);
  return Number.isNaN(epochMs) ? "" : toVnWallClock(epochMs);
}

/** "YYYY-MM-DD" thành "dd/mm/yyyy" mà không qua đối tượng Date. */
export function formatDateOnly(date: string): string {
  const [year, month, day] = date.split("-");
  return day ? `${day}/${month}/${year}` : date;
}

export function formatTimeVn(iso: string): string {
  return isoToVnInput(iso).slice(11) || iso;
}

export function formatDateTimeVn(iso: string): string {
  const local = isoToVnInput(iso);
  if (!local) return iso;
  return `${local.slice(11)} ${formatDateOnly(local.slice(0, 10))}`;
}
