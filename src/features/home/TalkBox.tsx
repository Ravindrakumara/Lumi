import { XMarkIcon } from "@heroicons/react/20/solid";
import { useEffect, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import UsageBanner from "../../components/molecules/UsageBanner";
import ChatWindow, { type VoiceLevels } from "../../components/organisms/ChatWindow";
import { useChatStore } from "../../store/chatStore";
import type { Subscription } from "../../types";

interface TalkBoxProps {
  subscription?: Subscription;
  voice: VoiceLevels;
  onClose: () => void;
  /** Which step of the day this is. */
  guide?: ReactNode;
}

/** The real conversation with Lumi, floating over whichever page is open.
 * Closing it also turns off the microphone and Lumi's voice. */
export default function TalkBox({ subscription, voice, onClose, guide }: TalkBoxProps) {
  const navigate = useNavigate();
  const { scene, sessionId, startNewSession } = useChatStore();

  function finishScene() {
    onClose();
    startNewSession();
    navigate(`/role-play/${sessionId}`);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section id="talk-box" className="hm-talk" aria-label="Talk with Lumi">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-[23px] font-extrabold">{scene ? scene.title : "Talk with Lumi"}</h2>
        <span className="flex items-center gap-1">
          {scene ? (
            <button type="button" onClick={finishScene} className="min-h-11 rounded-full bg-[#ffd257] px-4 text-[15px] font-bold text-[#17303a]">
              Finish
            </button>
          ) : (
            <Link to="/role-play" onClick={onClose} className="hm-line text-[15px]">
              Role play
            </Link>
          )}
          <button type="button" onClick={onClose} aria-label="Close talk" className="hm-round">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </span>
      </div>
      {guide}
      {subscription ? <UsageBanner subscription={subscription} /> : null}
      <div className="min-h-0 flex-1">
        <ChatWindow voice={voice} />
      </div>
    </section>
  );
}
