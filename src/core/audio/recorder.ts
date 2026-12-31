export type RecordingMime = "audio/webm" | "audio/mp4";
export type RecordingExt = "webm" | "mp4";

export interface RecordingResult {
  blob: Blob;
  mimeType: RecordingMime;
  ext: RecordingExt;
  durationMs: number;
}

export interface Recorder {
  start(): Promise<void>;
  stop(): Promise<RecordingResult>;
  cancel(): void;
  readonly state: "idle" | "recording";
}

export interface RecordingFormat {
  /** Value to pass to MediaRecorder (may include codecs). */
  recorderType: string;
  /** Codec-free type, as required for Supabase Storage contentType. */
  mimeType: RecordingMime;
  ext: RecordingExt;
}

const CANDIDATES: readonly RecordingFormat[] = [
  {
    recorderType: "audio/webm;codecs=opus",
    mimeType: "audio/webm",
    ext: "webm",
  },
  { recorderType: "audio/webm", mimeType: "audio/webm", ext: "webm" },
  { recorderType: "audio/mp4", mimeType: "audio/mp4", ext: "mp4" },
];

export function pickRecordingMime(
  isTypeSupported: (type: string) => boolean,
): RecordingFormat | null {
  return CANDIDATES.find((c) => isTypeSupported(c.recorderType)) ?? null;
}

export interface MediaRecorderRecorderOptions {
  /** Reuse an existing microphone stream (e.g. shared with pitch tracking). */
  stream?: MediaStream;
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
}

export class MediaRecorderRecorder implements Recorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private format: RecordingFormat | null = null;
  private micStream: MediaStream | null;
  private starting: Promise<void> | null = null;

  constructor(private readonly options: MediaRecorderRecorderOptions = {}) {
    this.micStream = options.stream ?? null;
  }

  get state(): "idle" | "recording" {
    return this.mediaRecorder?.state === "recording" ? "recording" : "idle";
  }

  /** Available after start(); share it with PitchTracker.attach(). */
  get stream(): MediaStream | null {
    return this.micStream;
  }

  start(): Promise<void> {
    // A double tap must not open the microphone twice.
    this.starting ??= this.open().finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  private async open(): Promise<void> {
    if (this.state === "recording") return;
    if (typeof MediaRecorder === "undefined") {
      throw new Error("Perekaman tidak didukung di peramban ini");
    }
    const format = pickRecordingMime((t) => MediaRecorder.isTypeSupported(t));
    if (!format) throw new Error("Format rekaman tidak didukung");

    if (!this.micStream) {
      const getUserMedia =
        this.options.getUserMedia ??
        ((c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c));
      this.micStream = await getUserMedia({ audio: true });
    }

    this.format = format;
    this.chunks = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(this.micStream, { mimeType: format.recorderType });
    } catch (error) {
      this.release();
      throw error;
    }
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.mediaRecorder = recorder;
    this.startedAt = performance.now();
    recorder.start();
  }

  stop(): Promise<RecordingResult> {
    const recorder = this.mediaRecorder;
    const format = this.format;
    if (!recorder || !format || recorder.state !== "recording") {
      return Promise.reject(new Error("Tidak sedang merekam"));
    }
    return new Promise<RecordingResult>((resolve, reject) => {
      recorder.onstop = () => {
        const durationMs = Math.round(performance.now() - this.startedAt);
        const blob = new Blob(this.chunks, { type: format.mimeType });
        this.release();
        resolve({
          blob,
          mimeType: format.mimeType,
          ext: format.ext,
          durationMs,
        });
      };
      recorder.onerror = () => {
        this.release();
        reject(new Error("Perekaman gagal"));
      };
      recorder.stop();
    });
  }

  cancel(): void {
    const recorder = this.mediaRecorder;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      if (recorder.state !== "inactive") recorder.stop();
    }
    this.release();
  }

  private release(): void {
    this.micStream?.getTracks().forEach((track) => track.stop());
    this.micStream = null;
    this.mediaRecorder = null;
    this.chunks = [];
  }
}
