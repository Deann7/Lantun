import { MediaRecorderRecorder, pickRecordingMime } from "./recorder";

describe("MediaRecorderRecorder", () => {
  function fakeStream() {
    const stop = vi.fn();
    return { stream: { getTracks: () => [{ stop }] } as unknown as MediaStream, stop };
  }

  afterEach(() => vi.unstubAllGlobals());

  it("opens the microphone once when start is called twice", async () => {
    class FakeRecorder {
      static isTypeSupported = () => true;
      state = "inactive";
      start() {
        this.state = "recording";
      }
    }
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    const { stream } = fakeStream();
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    const recorder = new MediaRecorderRecorder({ getUserMedia });

    await Promise.all([recorder.start(), recorder.start()]);

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(recorder.state).toBe("recording");
  });

  it("releases the microphone when the recorder cannot be created", async () => {
    class BrokenRecorder {
      static isTypeSupported = () => true;
      constructor() {
        throw new Error("unsupported");
      }
    }
    vi.stubGlobal("MediaRecorder", BrokenRecorder);
    const { stream, stop } = fakeStream();
    const recorder = new MediaRecorderRecorder({ getUserMedia: async () => stream });

    await expect(recorder.start()).rejects.toThrow("unsupported");
    expect(stop).toHaveBeenCalled();
  });
});

describe("pickRecordingMime", () => {
  it("prefers webm opus and strips codecs from the mime type", () => {
    expect(pickRecordingMime(() => true)).toEqual({
      recorderType: "audio/webm;codecs=opus",
      mimeType: "audio/webm",
      ext: "webm",
    });
  });

  it("falls back to plain webm", () => {
    const result = pickRecordingMime((t) => t === "audio/webm");
    expect(result).toEqual({
      recorderType: "audio/webm",
      mimeType: "audio/webm",
      ext: "webm",
    });
  });

  it("uses mp4 on Safari", () => {
    const result = pickRecordingMime((t) => t === "audio/mp4");
    expect(result).toEqual({
      recorderType: "audio/mp4",
      mimeType: "audio/mp4",
      ext: "mp4",
    });
  });

  it("returns null when nothing is supported", () => {
    expect(pickRecordingMime(() => false)).toBeNull();
  });
});
