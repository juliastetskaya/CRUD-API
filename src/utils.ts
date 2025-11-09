export function parseJsonSafe(body: string): any | null {
  try {
    return JSON.parse(body);
  } catch (e) {
    return null;
  }
}
