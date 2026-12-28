import Select from "../atoms/Select";
import type { Voice, VoiceMode } from "../../types";

// The offline voice mode is switched off (see /api/tts), so there is no mode
// to choose. Uncomment this and the Select below to bring it back.
// const MODE_OPTIONS: { value: VoiceMode; label: string }[] = [
//   { value: "auto", label: "Auto (online quality, offline fallback)" },
//   { value: "online", label: "Online only (natural neural voice)" },
//   { value: "offline", label: "Offline only (works with no internet)" },
// ];

interface VoiceSelectorProps {
  voices?: Voice[];
  voiceName: string;
  voiceMode: VoiceMode;
  onVoiceChange: (voice: string) => void;
  onModeChange: (mode: VoiceMode) => void;
}

export default function VoiceSelector({
  voices = [],
  voiceName,
  onVoiceChange,
}: VoiceSelectorProps) {
  const voiceOptions = voices.map((v) => ({ value: v.key, label: `${v.name} — ${v.accent} ${v.gender}` }));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Select label="Voice (accent / gender)" value={voiceName} onChange={onVoiceChange} options={voiceOptions} />
      {/* Voice mode selector, switched off:
      <Select
        label="Voice mode"
        value={voiceMode}
        onChange={(value) => onModeChange(value as VoiceMode)}
        options={MODE_OPTIONS}
      />
      */}
    </div>
  );
}
