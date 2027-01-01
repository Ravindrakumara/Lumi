import { useAuthStore } from "../../store/authStore";

/** Why a login ended, or what changed when somebody logged in. Stays until it is read. */
export default function LoginNotice() {
  const notice = useAuthStore((s) => s.notice);
  const read = useAuthStore((s) => s.readNotice);
  if (!notice) return null;
  return (
    <div role="alert" className="fixed inset-x-3 top-3 z-[200] mx-auto flex max-w-xl items-center gap-4 rounded-2xl bg-slate-900 px-5 py-4 text-base text-white shadow-2xl">
      <p className="min-w-0 flex-1">{notice}</p>
      <button type="button" onClick={read} className="min-h-11 shrink-0 rounded-xl bg-white px-4 font-bold text-slate-900">
        OK
      </button>
    </div>
  );
}
