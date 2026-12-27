"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchProvinces,
  fetchWardsByProvinceCode,
  reverseGeocodeCoords,
  type ReverseGeocodeResult,
} from "@/components/location/location-api";

export const locationKeys = {
  all: ["locations"] as const,
  provinces: () => [...locationKeys.all, "provinces"] as const,
  wards: (provinceCode: string) =>
    [...locationKeys.all, "wards", provinceCode] as const,
};

export function useProvinces() {
  return useQuery({
    queryKey: locationKeys.provinces(),
    queryFn: fetchProvinces,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useWards(provinceCode: string | null) {
  return useQuery({
    queryKey: locationKeys.wards(provinceCode ?? ""),
    queryFn: () => fetchWardsByProvinceCode(provinceCode!),
    enabled: Boolean(provinceCode),
    staleTime: 24 * 60 * 60 * 1000,
  });
}

function geolocationErrorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Bạn đã từ chối quyền truy cập vị trí. Hãy cấp quyền trong cài đặt trình duyệt.";
    case error.POSITION_UNAVAILABLE:
      return "Không xác định được vị trí GPS hiện tại. Vui lòng thử lại hoặc nhập thủ công.";
    case error.TIMEOUT:
      return "Quá thời gian chờ tín hiệu GPS. Vui lòng thử lại.";
    default:
      return "Không thể lấy vị trí hiện tại từ thiết bị.";
  }
}

export function useCurrentLocation() {
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const locate = useCallback(async (): Promise<ReverseGeocodeResult> => {
    setError(null);
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      const msg = "Trình duyệt hiện tại không hỗ trợ định vị GPS.";
      setError(msg);
      throw new Error(msg);
    }
    if (!window.isSecureContext) {
      const msg =
        "Định vị GPS yêu cầu kết nối HTTPS hoặc localhost. Vui lòng kiểm tra lại URL.";
      setError(msg);
      throw new Error(msg);
    }

    setIsLocating(true);
    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 12000,
            maximumAge: 60000,
          });
        },
      );

      const lat = Number(position.coords.latitude.toFixed(6));
      const lng = Number(position.coords.longitude.toFixed(6));
      return await reverseGeocodeCoords(lat, lng);
    } catch (err) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        "PERMISSION_DENIED" in err
          ? geolocationErrorMessage(err as GeolocationPositionError)
          : err instanceof Error
            ? err.message
            : "Không thể lấy vị trí hiện tại.";
      setError(message);
      throw new Error(message);
    } finally {
      setIsLocating(false);
    }
  }, []);

  return { locate, isLocating, error, clearError };
}
