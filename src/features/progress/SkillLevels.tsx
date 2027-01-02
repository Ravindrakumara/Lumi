import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { levelTestApi, type Skill } from "../../api/levelTestApi";
import { BANDS } from "../../constants/cefr";

const PRACTICE: Record<Skill["key"], { to: string; words: string }> = {
  speaking: { to: "/", words: "Talk with Lumi" },
  listening: { to: "/daily", words: "Practise listening" },
  reading: { to: "/daily", words: "Practise reading" },
  writing: { to: "/daily", words: "Practise writing" },
};

/** The level of each skill, the reason in the learner's own words, and the weakest one. */
export default function SkillLevels() {
  const { data, isError } = useQuery({ queryKey: ["level-test", "skills"], queryFn: levelTestApi.skills });
  if (isError) return <p className="hm-soft">Your skills could not be loaded. Please try again.</p>;
  if (!data) return null;
  const weakest = data.skills.find((skill) => skill.key === data.weakest);
  return (
    <>
      {data.skills.map(({ key, name, level, why, said }) => (
        <div key={key}>
          <div className="hm-skill">
            <span>{name}</span>
            <span className="hm-bar">
              <i style={{ width: `${level ? ((BANDS.indexOf(level) + 1) / BANDS.length) * 100 : 0}%` }} />
            </span>
            <b>{level ?? "Not tested"}</b>
          </div>
          {level ? (
            <details>
              <summary className="hm-line cursor-pointer">
                Why {level}?<span className="sr-only"> {name}</span>
              </summary>
              {said ? <p className="mb-2">You said: “{said}”</p> : null}
              <ul className="hm-soft mb-3 list-disc pl-5">
                {why.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      ))}
      {weakest ? (
        <p className="mt-5">
          <b>{weakest.name} needs the most practice.</b>{" "}
          <Link to={PRACTICE[weakest.key].to} className="hm-line">
            {PRACTICE[weakest.key].words}
          </Link>
        </p>
      ) : null}
    </>
  );
}
