export const presets = [
  "UAE/India Eligible AI Hackathons + Free Perks",
  "Audit URL: https://pico-space-program.devpost.com/",
  "Free Developer Credits & Perks Radar (Dec 2026)",
];
export function safe(url: string) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
}
