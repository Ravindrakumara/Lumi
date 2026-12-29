import { PauseCircleIcon, SpeakerWaveIcon } from "@heroicons/react/24/solid";
import Avatar from "../atoms/Avatar";
import Orb from "../atoms/Orb";

interface ChatBubbleProps {
  role: "user" | "assistant";
  text: string;
  userName?: string;
  /** A better way to say the learner's sentence, shown under it. */
  correction?: string | null;
  /** Renders a speaker control under the bubble. Only passed in text
   * mode: in voice mode the reply is already being spoken aloud. */
  onSpeak?: (text: string) => void;
  onStopSpeaking?: () => void;
  /** True while THIS bubble is the one being read out. */
  isSpeaking?: boolean;
}

/** The model answers in Markdown, so without this the bubbles showed raw
 * `**asterisks**` on screen. Escapes first and only then re-introduces the
 * handful of tags we actually want, so model/user text can never inject
 * markup of its own. */
function renderMarkdown(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  return escaped
    .replace(/`([^`\n]+)`/g, '<code class="rounded bg-black/5 px-1 py-0.5 text-[0.9em]">$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/\n/g, "<br/>");
}

const plain = (word: string) => word.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, "");

/** Which words of the better sentence are new: everything that is not in the
 * longest run of words both sentences share in the same order. */
function changed(said: string, better: string[]): boolean[] {
  const a = said.split(/\s+/).map(plain);
  const b = better.map(plain);
  const same = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      same[i][j] = a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const fresh = b.map(() => true);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      fresh[j] = false;
      i++;
      j++;
    } else if (same[i + 1][j] >= same[i][j + 1]) i++;
    else j++;
  }
  return fresh;
}

function Correction({ said, better }: { said: string; better: string }) {
  const words = better.split(/\s+/);
  const fresh = changed(said, words);
  return (
    <div className="mt-1.5 rounded-2xl rounded-tr-sm border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-ink-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-ink-100">
      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Say it like this</p>
      <p className="mt-0.5 leading-relaxed">
        {words.map((word, i) => (
          <span key={i}>
            {fresh[i] ? <strong className="text-emerald-700 dark:text-emerald-300">{word}</strong> : word}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

export default function ChatBubble({
  role,
  text,
  correction,
  userName = "You",
  onSpeak,
  onStopSpeaking,
  isSpeaking = false,
}: ChatBubbleProps) {
  const isUser = role === "user";

  return (
    <div className={`flex items-end gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
      {isUser ? <Avatar name={userName} size={30} /> : <Orb size={30} />}
      <div className={`flex max-w-[75%] flex-col ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={`rounded-2xl px-4 py-[13px] text-sm leading-relaxed
            ${
              isUser
                ? "rounded-br-sm bg-brand-500 text-white"
                : "rounded-bl-sm border border-slate-200 bg-white text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-100"
            }`}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }}
        />
        {isUser && correction ? <Correction said={text} better={correction} /> : null}
        {onSpeak ? (
          <button
            type="button"
            onClick={() => (isSpeaking ? onStopSpeaking?.() : onSpeak(correction ?? text))}
            aria-label={isSpeaking ? "Stop reading this message" : correction ? "Hear the better sentence" : "Read this message aloud"}
            className={`mt-1 flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors
              ${
                isSpeaking
                  ? "bg-live-500/10 text-live-600 dark:text-live-500"
                  : "text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:text-ink-400 dark:hover:bg-ink-800"
              }`}
          >
            {isSpeaking ? (
              <>
                <PauseCircleIcon className="h-3.5 w-3.5" />
                Stop
              </>
            ) : (
              <>
                <SpeakerWaveIcon className="h-3.5 w-3.5" />
                Listen
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
