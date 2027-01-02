import { useState } from "react";

/** Chrome shows a saved password before the page may read it, so the fields look
 * empty to us. index.css starts an animation on such a field, and the form hears it. */
export function useAutofilled() {
  const [autofilled, setAutofilled] = useState(false);
  return {
    autofilled,
    onAnimationStart: (event: React.AnimationEvent) => {
      if (event.animationName === "autofilled") setAutofilled(true);
    },
  };
}
