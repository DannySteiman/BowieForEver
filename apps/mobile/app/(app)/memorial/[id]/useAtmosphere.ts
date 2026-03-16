import { useEffect } from 'react';
import { Dimensions } from 'react-native';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  withDelay,
  type SharedValue,
} from 'react-native-reanimated';

const { width: W } = Dimensions.get('window');

// Deterministic particle config — no Math.random so renders are stable
const CONFIGS = [
  { xFrac: 0.05, size: 2.5, duration: 4200, delay: 0,    maxY: -90  },
  { xFrac: 0.18, size: 1.5, duration: 5600, delay: 600,  maxY: -70  },
  { xFrac: 0.30, size: 2.0, duration: 3900, delay: 1200, maxY: -110 },
  { xFrac: 0.42, size: 3.0, duration: 6100, delay: 300,  maxY: -80  },
  { xFrac: 0.55, size: 1.5, duration: 4600, delay: 900,  maxY: -95  },
  { xFrac: 0.65, size: 2.0, duration: 5100, delay: 150,  maxY: -75  },
  { xFrac: 0.75, size: 2.5, duration: 3600, delay: 750,  maxY: -100 },
  { xFrac: 0.83, size: 1.5, duration: 4900, delay: 450,  maxY: -85  },
  { xFrac: 0.91, size: 2.0, duration: 5300, delay: 1050, maxY: -65  },
  { xFrac: 0.12, size: 1.8, duration: 4300, delay: 1350, maxY: -105 },
];

export interface ParticleData {
  left: number;
  size: number;
  opacity: SharedValue<number>;
  translateY: SharedValue<number>;
}

// Each shared value is declared unconditionally (Rules of Hooks)
export function useAtmosphere(): ParticleData[] {
  const o0 = useSharedValue(0); const y0 = useSharedValue(0);
  const o1 = useSharedValue(0); const y1 = useSharedValue(0);
  const o2 = useSharedValue(0); const y2 = useSharedValue(0);
  const o3 = useSharedValue(0); const y3 = useSharedValue(0);
  const o4 = useSharedValue(0); const y4 = useSharedValue(0);
  const o5 = useSharedValue(0); const y5 = useSharedValue(0);
  const o6 = useSharedValue(0); const y6 = useSharedValue(0);
  const o7 = useSharedValue(0); const y7 = useSharedValue(0);
  const o8 = useSharedValue(0); const y8 = useSharedValue(0);
  const o9 = useSharedValue(0); const y9 = useSharedValue(0);

  const os = [o0, o1, o2, o3, o4, o5, o6, o7, o8, o9];
  const ys = [y0, y1, y2, y3, y4, y5, y6, y7, y8, y9];

  useEffect(() => {
    CONFIGS.forEach((cfg, i) => {
      os[i].value = withDelay(
        cfg.delay,
        withRepeat(withTiming(0.45, { duration: cfg.duration / 2 }), -1, true)
      );
      ys[i].value = withDelay(
        cfg.delay,
        withRepeat(withTiming(cfg.maxY, { duration: cfg.duration }), -1, false)
      );
    });
  }, []);

  return CONFIGS.map((cfg, i) => ({
    left: cfg.xFrac * W,
    size: cfg.size,
    opacity: os[i],
    translateY: ys[i],
  }));
}
