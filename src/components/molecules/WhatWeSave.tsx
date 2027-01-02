/** What Lumi saves, why, for how long and who reads it. Shown before the first
 * level test and on the profile page. */
export default function WhatWeSave({ keepDays }: { keepDays: number }) {
  return (
    <dl className="space-y-3 text-left text-[15px] leading-snug">
      <div>
        <dt className="font-bold">What we save</dt>
        <dd>What you say and write to Lumi, as text, and your results. We do not keep your voice. Your birth date too, if you give it: only you can see it.</dd>
      </div>
      <div>
        <dt className="font-bold">Why</dt>
        <dd>To find your level, and to choose the right practice and safety rules for your age.</dd>
      </div>
      <div>
        <dt className="font-bold">How long</dt>
        <dd>
          {keepDays
            ? `We delete your talks and answers after ${keepDays} days. Your levels stay until you delete your account.`
            : "Until you delete your account. You can do that on your profile page."}
        </dd>
      </div>
      <div>
        <dt className="font-bold">Who reads it</dt>
        <dd>
          An AI service outside Lumi (Hugging Face and its partners) reads your words to answer and to mark them. It
          also gets your age and your practice results, so Lumi can help you better. We always take out your name, email and
          phone number first. A voice service (Microsoft) reads Lumi&apos;s answers aloud, without your name. Other learners
          never see your words.
        </dd>
      </div>
    </dl>
  );
}
