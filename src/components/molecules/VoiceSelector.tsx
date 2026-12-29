import { useQuery } from "@tanstack/react-query";
import { voiceApi } from "../../api/voiceApi";
import type { Voice } from "../../types";
import Select from "../atoms/Select";

/** "Jenny, American woman" */
function describe({ name, accent, gender }: Voice) {
  return `${name}, ${accent} ${gender === "Female" ? "woman" : "man"}`;
}

export function useVoices() {
  const { data = [] } = useQuery({ queryKey: ["voices"], queryFn: voiceApi.listVoices });
  return [...data]
    .sort((a, b) => a.gender.localeCompare(b.gender))
    .map((voice) => ({ value: voice.key, label: describe(voice) }));
}

export default function VoiceSelector({ value, onChange }: { value: string; onChange: (voice: string) => void }) {
  const options = useVoices();
  if (!options.length) return null;
  return <Select label="Lumi's voice" value={value} onChange={onChange} options={options} />;
}
