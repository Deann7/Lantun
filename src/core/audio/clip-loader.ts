const buffers = new Map<string, Promise<AudioBuffer | null>>();

/** Fetches and decodes a clip once; resolves null when it cannot be loaded. */
export function loadClipBuffer(
  context: BaseAudioContext,
  url: string,
): Promise<AudioBuffer | null> {
  let pending = buffers.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((response) =>
        response.ok ? response.arrayBuffer() : Promise.reject(new Error("clip")),
      )
      .then((data) => context.decodeAudioData(data))
      .catch(() => {
        buffers.delete(url);
        return null;
      });
    buffers.set(url, pending);
  }
  return pending;
}

/** Waits for the clips, but never longer than `timeoutMs`; missing ones come back as null. */
export async function loadClipBuffers(
  context: BaseAudioContext,
  urls: readonly string[],
  timeoutMs = 2000,
): Promise<(AudioBuffer | null)[]> {
  const timeout = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), timeoutMs),
  );
  return Promise.all(
    urls.map((url) => Promise.race([loadClipBuffer(context, url), timeout])),
  );
}
