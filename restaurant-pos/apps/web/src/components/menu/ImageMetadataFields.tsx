"use client";

import { useTranslations } from "next-intl";
import type { ImageMetadata } from "@/lib/menu/types";

export function ImageMetadataFields({
  value,
  onChange,
}: {
  value: ImageMetadata;
  onChange: (next: ImageMetadata) => void;
}) {
  const t = useTranslations();
  const update = (key: keyof ImageMetadata, next: string) => onChange({ ...value, [key]: next });

  return (
    <div className="space-y-2">
      <input
        className="control-input"
        placeholder={t("menu.fields.imageUrl")}
        value={value.imageUrl}
        onChange={(event) => update("imageUrl", event.target.value)}
      />
      <input
        className="control-input"
        placeholder={t("menu.fields.imageAlt")}
        value={value.imageAlt}
        onChange={(event) => update("imageAlt", event.target.value)}
      />
      <input
        className="control-input"
        placeholder={t("menu.fields.imageCredit")}
        value={value.imageCredit}
        onChange={(event) => update("imageCredit", event.target.value)}
      />
      {value.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value.imageUrl} alt={value.imageAlt} className="h-24 w-full rounded-lg object-cover" />
      ) : null}
    </div>
  );
}
