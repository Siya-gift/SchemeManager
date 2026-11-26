import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const COUNT_DURATION = 0.45;

export function useQuickCount(target) {
  const [displayCount, setDisplayCount] = useState(0);
  const countRef = useRef(null);
  const currentCountRef = useRef(0);

  useEffect(() => {
    const element = countRef.current;
    const startValue = currentCountRef.current;

    if (!element || startValue === target) return;

    const counter = { value: startValue };
    const countTween = gsap.to(counter, {
      value: target,
      duration: COUNT_DURATION,
      ease: "power2.out",
      onUpdate: () => {
        const nextCount = Math.round(counter.value);
        currentCountRef.current = nextCount;
        element.textContent = String(nextCount);
      },
      onComplete: () => {
        currentCountRef.current = target;
        setDisplayCount(target);
      },
    });
    const motionTween = gsap.fromTo(
      element,
      { y: target > startValue ? 8 : -8, opacity: 0.4 },
      {
        y: 0,
        opacity: 1,
        duration: 0.2,
        ease: "power2.out",
        clearProps: "transform",
      },
    );

    return () => {
      countTween.kill();
      motionTween.kill();
    };
  }, [target]);

  return { displayCount, countRef };
}
