"use client";

import { useMemo } from "react";
import { Label } from "@/components/ui/label";
import { normalizeVnText } from "@/components/location/location-api";
import { SearchableSelect } from "@/components/location/searchable-select";
import { useProvinces, useWards } from "@/components/location/use-locations";

interface VnAddressFieldsProps {
  provinceValue: string;
  wardValue?: string;
  onProvinceChange: (provinceName: string, provinceCode: string) => void;
  onWardChange?: (wardFullName: string, wardCode: string) => void;
  showWard?: boolean;
  wardRequired?: boolean;
  provinceRequired?: boolean;
  provinceError?: string;
  wardError?: string;
  provinceId?: string;
  wardId?: string;
  provinceLabel?: string;
  wardLabel?: string;
  wardHint?: string;
  compact?: boolean;
}

function stripProvincePrefix(normalized: string): string {
  for (const prefix of ["thanh pho ", "tp ", "tinh "]) {
    if (normalized.startsWith(prefix)) {
      return normalized.slice(prefix.length).trim();
    }
  }
  return normalized;
}

function stripWardPrefix(normalized: string): string {
  for (const prefix of ["phuong ", "xa ", "thi tran ", "dac khu "]) {
    if (normalized.startsWith(prefix)) {
      return normalized.slice(prefix.length).trim();
    }
  }
  return normalized;
}

export function VnAddressFields({
  provinceValue,
  wardValue = "",
  onProvinceChange,
  onWardChange,
  showWard = true,
  wardRequired = false,
  provinceRequired = true,
  provinceError,
  wardError,
  provinceId = "vn-province",
  wardId = "vn-ward",
  provinceLabel = "Tỉnh / Thành phố",
  wardLabel = "Phường / Xã",
  wardHint,
  compact = false,
}: VnAddressFieldsProps) {
  const provincesQuery = useProvinces();
  const provinces = useMemo(
    () => provincesQuery.data ?? [],
    [provincesQuery.data],
  );

  const matchedProvince = useMemo(() => {
    const raw = provinceValue.trim();
    if (!raw || provinces.length === 0) return null;
    const norm = normalizeVnText(raw);
    const stripped = stripProvincePrefix(norm);
    return (
      provinces.find((p) => p.code === raw) ??
      provinces.find((p) => {
        const pn = normalizeVnText(p.name);
        const pf = normalizeVnText(p.full_name);
        const pe = normalizeVnText(p.name_en);
        return (
          pn === norm ||
          pf === norm ||
          pe === norm ||
          pn === stripped ||
          stripProvincePrefix(pf) === stripped
        );
      }) ??
      null
    );
  }, [provinceValue, provinces]);

  const provinceCode = matchedProvince?.code ?? null;
  const wardsQuery = useWards(showWard ? provinceCode : null);
  const wards = useMemo(() => wardsQuery.data ?? [], [wardsQuery.data]);

  const matchedWard = useMemo(() => {
    const raw = wardValue.trim();
    if (!raw || wards.length === 0) return null;
    const norm = normalizeVnText(raw);
    const stripped = stripWardPrefix(norm);
    return (
      wards.find((w) => w.code === raw) ??
      wards.find(
        (w) =>
          normalizeVnText(w.full_name) === norm ||
          normalizeVnText(w.name) === norm ||
          stripWardPrefix(normalizeVnText(w.full_name)) === stripped,
      ) ??
      null
    );
  }, [wardValue, wards]);

  const provinceOptions = useMemo(
    () =>
      provinces.map((p) => ({
        value: p.code,
        label: p.full_name,
        searchText: `${p.name} ${p.name_en} ${p.codename}`,
      })),
    [provinces],
  );

  const wardOptions = useMemo(
    () =>
      wards.map((w) => ({
        value: w.code,
        label: w.full_name,
        searchText: `${w.name} ${w.name_en} ${w.codename}`,
      })),
    [wards],
  );

  const provinceErrId = `${provinceId}-err`;
  const wardErrId = `${wardId}-err`;

  return (
    <>
      <div className={compact ? "space-y-1" : "space-y-1.5"}>
        <Label htmlFor={provinceId} className={compact ? "text-[11px]" : undefined}>
          {provinceLabel}
          {provinceRequired ? " *" : ""}
        </Label>
        <SearchableSelect
          id={provinceId}
          options={provinceOptions}
          value={matchedProvince?.code ?? ""}
          displayFallback={!matchedProvince ? provinceValue : undefined}
          placeholder="Chọn tỉnh / thành phố (34 đơn vị)"
          searchPlaceholder="Tìm tỉnh/thành (VD: dong nai, hcm)…"
          loading={provincesQuery.isLoading}
          invalid={Boolean(provinceError)}
          describedBy={provinceError ? provinceErrId : undefined}
          compact={compact}
          onSelect={(opt) => {
            const chosen = provinces.find((p) => p.code === opt.value);
            if (!chosen) return;
            const changedProvince = chosen.code !== matchedProvince?.code;
            onProvinceChange(chosen.name, chosen.code);
            if (changedProvince && onWardChange) {
              onWardChange("", "");
            }
          }}
        />
        {provinceError ? (
          <p id={provinceErrId} role="alert" className="text-xs font-medium text-destructive">
            {provinceError}
          </p>
        ) : null}
      </div>

      {showWard ? (
        <div className={compact ? "space-y-1" : "space-y-1.5"}>
          <Label htmlFor={wardId} className={compact ? "text-[11px]" : undefined}>
            {wardLabel}
            {wardRequired ? " *" : ""}{" "}
            {wardHint ? (
              <span className="font-normal text-muted-foreground">({wardHint})</span>
            ) : null}
          </Label>
          <SearchableSelect
            id={wardId}
            options={wardOptions}
            value={matchedWard?.code ?? ""}
            displayFallback={!matchedWard ? wardValue : undefined}
            placeholder={
              provinceCode
                ? "Chọn phường / xã"
                : "Chọn tỉnh / thành phố trước"
            }
            searchPlaceholder="Tìm phường / xã (không dấu)…"
            disabled={!provinceCode}
            loading={Boolean(provinceCode) && wardsQuery.isLoading}
            invalid={Boolean(wardError)}
            describedBy={wardError ? wardErrId : undefined}
            compact={compact}
            onSelect={(opt) => {
              const chosen = wards.find((w) => w.code === opt.value);
              if (!chosen || !onWardChange) return;
              onWardChange(chosen.full_name, chosen.code);
            }}
          />
          {wardError ? (
            <p id={wardErrId} role="alert" className="text-xs font-medium text-destructive">
              {wardError}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
