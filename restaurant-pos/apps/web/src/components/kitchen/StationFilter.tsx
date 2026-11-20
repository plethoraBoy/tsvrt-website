"use client";

import { useTranslations } from "next-intl";
import { KITCHEN_STATIONS, type StationSelection } from "@/lib/kitchen/types";

interface StationFilterProps {
  value: StationSelection;
  onChange: (value: StationSelection) => void;
}

export default function StationFilter({ value, onChange }: StationFilterProps) {
  const t = useTranslations();

  return (
    <div
      role="group"
      aria-label={t("kitchen.filters.stationLabel")}
      className="flex flex-wrap items-center gap-1.5"
      data-testid="kitchen-station-filter"
    >
      <button
        type="button"
        aria-pressed={value === ""}
        onClick={() => onChange("")}
        className={value === "" ? "chip chip-active" : "chip transition motion-reduce:transition-none hover:border-primary/40 hover:text-primary"}
        data-testid="kitchen-station-all"
      >
        {t("kitchen.all")}
      </button>
      {KITCHEN_STATIONS.map((station) => (
        <button
          key={station}
          type="button"
          aria-pressed={value === station}
          onClick={() => onChange(station)}
          className={value === station ? "chip chip-active" : "chip transition motion-reduce:transition-none hover:border-primary/40 hover:text-primary"}
          data-testid={`kitchen-station-${station.toLowerCase()}`}
        >
          {t(`kitchen.stations.${station.toLowerCase()}`)}
        </button>
      ))}
    </div>
  );
}
