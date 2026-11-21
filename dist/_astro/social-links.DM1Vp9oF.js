const PLATFORMS = [
  { name: "X (Twitter)", hostRe: /(?:^|\.)(?:twitter\.com|x\.com)$/i, pathRe: /^\/(@?[A-Za-z0-9_]{1,30})(?:\/|$)/, url: u => "https://x.com/" + u },
  { name: "Instagram", hostRe: /(?:^|\.)instagram\.com$/i, pathRe: /^\/(?!p\/|reel\/|stories\/)([A-Za-z0-9_.]{1,30})(?:\/|$)/, url: u => "https://www.instagram.com/" + u },
  { name: "GitHub", hostRe: /(?:^|\.)github\.com$/i, pathRe: /^\/([A-Za-z0-9-]{1,39})(?:\/|$)/, url: u => "https://github.com/" + u },
  { name: "YouTube", hostRe: /(?:^|\.)youtube\.com$/i, pathRe: /^\/(?:@|c\/|user\/|channel\/)?([A-Za-z0-9_.-]{2,50})(?:\/|$)/, url: u => "https://www.youtube.com/@" + u.replace(/^@/, "") },
  { name: "LinkedIn", hostRe: /(?:^|\.)linkedin\.com$/i, pathRe: /^\/(?:in|company)\/([A-Za-z0-9_-]{2,80})(?:\/|$)/, url: u => "https://www.linkedin.com/in/" + u },
  { name: "TikTok", hostRe: /(?:^|\.)tiktok\.com$/i, pathRe: /^\/@?([A-Za-z0-9_.]{2,30})(?:\/|$)/, url: u => "https://www.tiktok.com/@" + u.replace(/^@/, "") },
  { name: "Reddit", hostRe: /(?:^|\.)reddit\.com$/i, pathRe: /^\/(?:u|user)\/([A-Za-z0-9_-]{2,30})(?:\/|$)/, url: u => "https://www.reddit.com/user/" + u },
  { name: "Threads", hostRe: /(?:^|\.)threads\.net$/i, pathRe: /^\/@?([A-Za-z0-9_.]{1,30})(?:\/|$)/, url: u => "https://www.threads.net/@" + u.replace(/^@/, "") },
  { name: "Bluesky", hostRe: /(?:^|\.)bsky\.app$/i, pathRe: /^\/profile\/([A-Za-z0-9_.-]+)(?:\/|$)/, url: u => "https://bsky.app/profile/" + (u.includes(".") ? u : u + ".bsky.social") },
  { name: "Twitch", hostRe: /(?:^|\.)twitch\.tv$/i, pathRe: /^\/([A-Za-z0-9_]{2,30})(?:\/|$)/, url: u => "https://www.twitch.tv/" + u },
  { name: "Pinterest", hostRe: /(?:^|\.)pinterest\.com$/i, pathRe: /^\/([A-Za-z0-9_]{2,30})(?:\/|$)/, url: u => "https://www.pinterest.com/" + u },
  { name: "Mastodon", hostRe: /(?:^|\.)mastodon\.social$/i, pathRe: /^\/@?([A-Za-z0-9_]{1,30})(?:\/|$)/, url: u => "https://mastodon.social/@" + u.replace(/^@/, "") }
];
export function p(raw) {
  let str = String(raw || "").trim();
  if (!str) return null;
  if (!/^https?:\/\//i.test(str)) str = "https://" + str;
  try {
    const u = new URL(str);
    for (const pl of PLATFORMS) {
      if (pl.hostRe.test(u.hostname)) {
        const m = u.pathname.match(pl.pathRe);
        const username = m ? m[1].replace(/^@/, "") : "";
        return { platformName: pl.name, username, canonical: username ? pl.url(username) : (u.origin + u.pathname.replace(/\/+$/, "")) };
      }
    }
  } catch (e) {}
  return null;
}
export function h(handle) {
  const clean = String(handle || "").trim().replace(/^@/, "").replace(/[^A-Za-z0-9_.-]/g, "");
  if (!clean) return [];
  return PLATFORMS.map(pl => ({ name: pl.name, url: pl.url(clean) }));
}