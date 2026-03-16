import { useEffect } from 'react';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
} from 'react-native-reanimated';

export type PetState = 'breathing' | 'tailWag' | 'lying' | 'observing';

export function usePetAnimation() {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const translateY = useSharedValue(0);

  function breathe() {
    scale.value = withRepeat(withTiming(1.04, { duration: 3000 }), -1, true);
    rotate.value = withTiming(0, { duration: 500 });
    translateY.value = withRepeat(withTiming(-4, { duration: 3000 }), -1, true);
  }

  function tailWag() {
    rotate.value = withRepeat(
      withSequence(
        withTiming(5, { duration: 150 }),
        withTiming(-5, { duration: 150 }),
      ),
      6, true
    );
  }

  function lying() {
    translateY.value = withTiming(20, { duration: 800 });
    scale.value = withTiming(1.1, { duration: 800 });
    rotate.value = withTiming(0, { duration: 500 });
  }

  function observing() {
    translateY.value = withTiming(0, { duration: 500 });
    scale.value = withTiming(1, { duration: 300 });
    rotate.value = withSequence(
      withTiming(8, { duration: 600 }),
      withDelay(1500, withTiming(0, { duration: 600 }))
    );
  }

  // Exposed triggers for tap/long-press interactions (Sprint 006)
  function triggerTailWag() {
    tailWag();
    setTimeout(() => breathe(), 2000);
  }

  function triggerLying() {
    lying();
    setTimeout(() => breathe(), 3000);
  }

  function triggerBreathe() {
    breathe();
  }

  useEffect(() => {
    breathe();
    const states: PetState[] = ['breathing', 'tailWag', 'lying', 'observing', 'breathing', 'breathing'];
    const interval = setInterval(() => {
      const next = states[Math.floor(Math.random() * states.length)];
      if (next === 'tailWag') tailWag();
      else if (next === 'lying') lying();
      else if (next === 'observing') observing();
      else breathe();
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return { scale, rotate, translateY, triggerTailWag, triggerLying, triggerBreathe };
}
