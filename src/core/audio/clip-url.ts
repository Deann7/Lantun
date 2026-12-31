/** A clip is either a file name under `baseUrl` or a full https URL (served from storage). */
export function resolveClipUrl(baseUrl: string, file: string): string {
  return /^https?:\/\//.test(file) ? file : `${baseUrl}${file}`;
}
