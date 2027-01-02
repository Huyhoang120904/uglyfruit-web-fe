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

/** Hiển thị khoảng đón–rời theo giờ Việt Nam, luôn kèm ngày ở giờ đón. */
export function formatPickupRangeVn(
  pickupIso: string,
  departureIso: string,
): string {
  const pickupLocal = isoToVnInput(pickupIso);
  const departureLocal = isoToVnInput(departureIso);
  if (!pickupLocal) return pickupIso;
  const pickupLabel = `${pickupLocal.slice(11)} ${formatDateOnly(pickupLocal.slice(0, 10))}`;
  if (!departureLocal) return pickupLabel;
  if (pickupLocal.slice(0, 10) === departureLocal.slice(0, 10)) {
    return `${pickupLabel} → ${departureLocal.slice(11)}`;
  }
  return `${pickupLabel} → ${departureLocal.slice(11)} ${formatDateOnly(departureLocal.slice(0, 10))}`;
}

/** Dịch chuỗi "YYYY-MM-DD" theo số ngày bằng phép toán UTC thuần tuý. */
export function shiftDateOnly(date: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day + deltaDays);
  return new Date(ms).toISOString().slice(0, 10);
}

function parseClockMinutes(clock: string | null | undefined): number | null {
  if (!clock) return null;
  const match = /^(\d{2}):(\d{2})/.exec(clock.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  return hours * 60 + minutes;
}

/**
 * Suy ra ngày giờ Việt Nam cho từng điểm dừng từ giờ đến mục tiêu khi biết ngày nhận.
 * Đi ngược từ điểm cuối (nhà máy) về đầu; nếu mốc sớm hơn có giờ HH:MM lớn hơn mốc sau
 * thì lùi 1 ngày (đón từ hôm trước).
 */
export function resolvePlannedStopTimes(
  stops: ReadonlyArray<{
    eta_time?: string | null;
    departure_time?: string | null;
  }>,
  receivingDate: string | null,
  targetArrivalTime: string,
): Array<{ etaLabel: string; departureLabel: string | null }> {
  if (!receivingDate) {
    return stops.map((stop) => ({
      etaLabel: stop.eta_time ?? "--:--",
      departureLabel: stop.departure_time ?? null,
    }));
  }

  const results: Array<{ etaLabel: string; departureLabel: string | null }> =
    new Array(stops.length);

  let curDate = receivingDate;
  let nextMinutes = parseClockMinutes(targetArrivalTime) ?? 24 * 60;

  for (let i = stops.length - 1; i >= 0; i -= 1) {
    const stop = stops[i];
    if (!stop) {
      results[i] = { etaLabel: "--:--", departureLabel: null };
      continue;
    }
    const depRaw = stop.departure_time ?? null;
    const etaRaw = stop.eta_time ?? null;

    let departureLabel: string | null = null;
    if (depRaw) {
      if (depRaw.includes("T")) {
        departureLabel = formatDateTimeVn(depRaw);
        const local = isoToVnInput(depRaw);
        if (local) {
          curDate = local.slice(0, 10);
          nextMinutes = parseClockMinutes(local.slice(11)) ?? nextMinutes;
        }
      } else {
        const depMinutes = parseClockMinutes(depRaw);
        if (depMinutes !== null) {
          if (depMinutes > nextMinutes) {
            curDate = shiftDateOnly(curDate, -1);
          }
          nextMinutes = depMinutes;
          departureLabel = `${depRaw.slice(0, 5)} ${formatDateOnly(curDate)}`;
        } else {
          departureLabel = depRaw;
        }
      }
    }

    let etaLabel = "--:--";
    if (etaRaw) {
      if (etaRaw.includes("T")) {
        etaLabel = formatDateTimeVn(etaRaw);
        const local = isoToVnInput(etaRaw);
        if (local) {
          curDate = local.slice(0, 10);
          nextMinutes = parseClockMinutes(local.slice(11)) ?? nextMinutes;
        }
      } else {
        const etaMinutes = parseClockMinutes(etaRaw);
        if (etaMinutes !== null) {
          if (etaMinutes > nextMinutes) {
            curDate = shiftDateOnly(curDate, -1);
          }
          nextMinutes = etaMinutes;
          etaLabel = `${etaRaw.slice(0, 5)} ${formatDateOnly(curDate)}`;
        } else {
          etaLabel = etaRaw;
        }
      }
    }

    results[i] = { etaLabel, departureLabel };
  }

  return results;
}
