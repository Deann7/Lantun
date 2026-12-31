import type { SpeechSynthLike } from "./web-speech-tts";
import { WebSpeechTTS } from "./web-speech-tts";

interface FakeUtterance {
  text: string;
  lang: string;
  rate: number;
  voice: SpeechSynthesisVoice | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onboundary: ((e: { charIndex: number }) => void) | null;
}

function voice(name: string, lang: string): SpeechSynthesisVoice {
  return { name, lang } as SpeechSynthesisVoice;
}

function createFake(voices: SpeechSynthesisVoice[] = []) {
  const spoken: FakeUtterance[] = [];
  const log: string[] = [];
  const synth = {
    speak: vi.fn((u: FakeUtterance) => {
      log.push("speak");
      spoken.push(u);
    }),
    cancel: vi.fn(() => {
      log.push("cancel");
    }),
    resume: vi.fn(),
    getVoices: () => voices,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const tts = new WebSpeechTTS({
    synth: synth as unknown as SpeechSynthLike,
    createUtterance: (text) =>
      ({
        text,
        lang: "",
        rate: 1,
        voice: null,
        onend: null,
        onerror: null,
        onboundary: null,
      }) as unknown as SpeechSynthesisUtterance,
    resumeIntervalMs: 100,
  });
  return { tts, synth, spoken, log };
}

describe("WebSpeechTTS", () => {
  it("defaults to id-ID at rate 0.8 and picks an Indonesian voice", async () => {
    const { tts, spoken } = createFake([
      voice("English", "en-US"),
      voice("Damayanti", "id-ID"),
    ]);
    const done = tts.speak("Saya mau minum");
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    const u = spoken[0]!;
    expect(u.lang).toBe("id-ID");
    expect(u.rate).toBe(0.8);
    expect(u.voice?.name).toBe("Damayanti");
    expect(tts.lastVoice).toEqual({ name: "Damayanti", lang: "id-ID" });
    u.onend?.();
    await done;
  });

  it("cancels pending speech before speaking", async () => {
    const { tts, spoken, log } = createFake([voice("Id", "id-ID")]);
    const done = tts.speak("Halo");
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    expect(log).toEqual(["cancel", "speak"]);
    spoken[0]!.onend?.();
    await done;
  });

  it("forwards boundary char indexes", async () => {
    const { tts, spoken } = createFake([voice("Id", "id-ID")]);
    const onBoundary = vi.fn();
    const done = tts.speak("Saya mau", { onBoundary, rate: 0.6 });
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    expect(spoken[0]!.rate).toBe(0.6);
    spoken[0]!.onboundary?.({ charIndex: 5 });
    expect(onBoundary).toHaveBeenCalledWith(5);
    spoken[0]!.onend?.();
    await done;
  });

  it("resolves on canceled errors and rejects on others", async () => {
    const { tts, spoken } = createFake([voice("Id", "id-ID")]);
    const first = tts.speak("a");
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    spoken[0]!.onerror?.({ error: "canceled" });
    await expect(first).resolves.toBeUndefined();

    const second = tts.speak("b");
    await vi.waitFor(() => expect(spoken).toHaveLength(2));
    spoken[1]!.onerror?.({ error: "synthesis-failed" });
    await expect(second).rejects.toThrow("synthesis-failed");
  });

  it("keeps long utterances alive with resume()", async () => {
    vi.useFakeTimers();
    try {
      const { tts, synth, spoken } = createFake([voice("Id", "id-ID")]);
      const done = tts.speak("panjang");
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(250);
      expect(synth.resume).toHaveBeenCalledTimes(2);
      spoken[0]!.onend?.();
      await done;
      await vi.advanceTimersByTimeAsync(300);
      expect(synth.resume).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports unsupported without speechSynthesis", () => {
    expect(new WebSpeechTTS({ synth: null }).isSupported()).toBe(false);
  });
});
