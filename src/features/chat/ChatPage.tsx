import { useQuery } from "@tanstack/react-query";
import { profileApi } from "../../api/profileApi";
import { HeroWave } from "../../components/atoms/HeroWave";
import LevelPath from "../../components/molecules/LevelPath";
import ChatWindow from "../../components/organisms/ChatWindow";
import { useAuth } from "../../hooks/useAuth";

export default function ChatPage() {
  const { user } = useAuth();
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: profileApi.get });
  const firstName = user?.name?.split(" ")[0] || "there";

  return (
    <div className="flex h-full flex-col gap-[18px]">
      <div className="relative min-h-[120px] overflow-hidden rounded-[24px] px-6 py-6 sm:px-7">
        <HeroWave height={220} />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-[22px] font-extrabold text-sky-ink sm:text-[27px]">Hello, {firstName}! 👋</p>
            <p className="mt-1.5 text-sm font-bold text-sky-ink">
              {profile?.cefr_level ? `You're at ${profile.cefr_level}. Keep walking!` : "Let's get started."}
            </p>
          </div>
          {/* On a phone the heading needs the width more than the path does. */}
          <div className="hidden shrink-0 sm:block">
            <LevelPath level={profile?.cefr_level} />
          </div>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <ChatWindow />
      </div>
    </div>
  );
}
