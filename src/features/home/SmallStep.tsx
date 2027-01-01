import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { dailyApi, type SmallSteps } from "../../api/dailyApi";

export const useSteps = (on = true) => useQuery({ queryKey: ["steps"], queryFn: dailyApi.steps, enabled: on });

const NEEDS: Record<SmallSteps["left"][number]["key"], { name: string; to: string }> = {
  lessons: { name: "Lessons", to: "/lessons" },
  lanterns: { name: "Lanterns", to: "/pronunciation" },
  words: { name: "Words", to: "/review" },
};

/** The next small step inside the level, such as B1.2, and what it still needs. */
export default function SmallStep() {
  const { data } = useSteps();
  if (!data) return null;
  return (
    <section className="hm-panel">
      <h2>{data.next ? `Your next small step: ${data.next}` : `All ${data.all} steps of ${data.level} are done!`}</h2>
      <p className="hm-soft">
        {data.next
          ? `${data.level} has ${data.all} small steps. ${data.done ? `You did ${data.done}.` : "This is your first one."}`
          : "Take the level test to move up."}
      </p>
      {data.left.map(({ key, have, need }) => (
        <Link key={key} to={NEEDS[key].to} className="hm-skill">
          <span>{NEEDS[key].name}</span>
          <span className="hm-bar">
            <i style={{ width: `${need ? (have / need) * 100 : 100}%` }} />
          </span>
          <b>{have >= need ? "Done" : `${have} of ${need}`}</b>
        </Link>
      ))}
    </section>
  );
}
