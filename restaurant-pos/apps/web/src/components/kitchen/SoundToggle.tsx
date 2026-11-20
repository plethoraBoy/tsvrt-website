"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";

interface SoundToggleProps {
  muted: boolean;
  onToggle: () => void;
}

export default function SoundToggle({ muted, onToggle }: SoundToggleProps) {
  const t = useTranslations();
  const label = muted ? t("kitchen.alerts.unmute") : t("kitchen.alerts.mute");

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={!muted}
      aria-label={label}
      title={label}
      className="btn-secondary flex items-center gap-2 px-3 py-2 text-sm"
      data-testid="kitchen-sound-toggle"
    >
      {muted ? (
        <VolumeX size={16} aria-hidden="true" />
      ) : (
        <Volume2 size={16} aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}
