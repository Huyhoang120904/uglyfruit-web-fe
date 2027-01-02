import { ApiProblemError } from "@/lib/fetch-client";

/** Thông báo lỗi từ backend, kèm chi tiết từng trường nếu là lỗi 422. */
export function describeApiError(error: unknown): string {
  if (!(error instanceof Error)) return "Vui lòng thử lại.";
  if (!(error instanceof ApiProblemError)) return error.message;

  const details = (error.problem.errors ?? [])
    .map((item) => {
      const message = item.message ?? item.msg;
      const field = item.field?.replace(/^body\./, "");
      return field && message ? `${field}: ${message}` : message;
    })
    .filter(Boolean);
  return details.length > 0
    ? `${error.message} ${details.join("; ")}`
    : error.message;
}

/** Bản ghi đã đổi trạng thái hoặc không còn nữa, cần tải lại danh sách. */
export function isStaleResourceError(error: unknown): boolean {
  return (
    error instanceof ApiProblemError &&
    (error.status === 409 || error.status === 404)
  );
}

/** Yêu cầu quá thời gian chờ phản hồi; máy chủ có thể đã xử lý xong. */
export function isRequestTimeoutError(error: unknown): boolean {
  return error instanceof ApiProblemError && error.code === "REQUEST_TIMEOUT";
}
