// 에셋 없이 WebAudio로 합성하는 가벼운 효과음.
// "탁탁" 손맛의 핵심: 자동완성 수락음(accept)과 완료 팡파레(complete).

let ctx: AudioContext | null = null;
let enabled = true;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setSound(on: boolean) {
  enabled = on;
}
export function isSound() {
  return enabled;
}

function tone(
  freq: number,
  dur: number,
  opts: { type?: OscillatorType; gain?: number; delay?: number; sweepTo?: number } = {},
) {
  const c = ac();
  if (!c || !enabled) return;
  const { type = "sine", gain = 0.08, delay = 0, sweepTo } = opts;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (sweepTo) o.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  /** 일반 키 정타 — 아주 짧고 작은 틱 */
  tick() {
    tone(420, 0.025, { type: "square", gain: 0.022 });
  },
  /** 자동완성 수락 — 경쾌한 "탁" */
  accept() {
    tone(740, 0.06, { type: "triangle", gain: 0.12, sweepTo: 1180 });
  },
  /** 오타 — 짧은 저음 부저 */
  error() {
    tone(150, 0.1, { type: "sawtooth", gain: 0.05, sweepTo: 90 });
  },
  /** 콤보 마일스톤(10, 20, ...) — 살짝 높은 띵 */
  milestone() {
    tone(1320, 0.08, { type: "sine", gain: 0.09 });
  },
  /** 한 번에 왕창 맞음(자동완성/포맷) — 빠른 상승 "촤라락" */
  burst() {
    [620, 820, 1040, 1280, 1560].forEach((f, i) =>
      tone(f, 0.09, { type: "triangle", gain: 0.1, delay: i * 0.034 }),
    );
  },
  /** 완료 — C·E·G·C 아르페지오 */
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, 0.18, { type: "triangle", gain: 0.1, delay: i * 0.075 }),
    );
  },
};
