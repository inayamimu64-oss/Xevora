export const ASSETS = {
  authBanner: '/src/assets/images/xevora_auth_banner_1798365246310.jpg',
  defaultCover: '/src/assets/images/xevora_cover_default_1798365244751.jpg',
  reelCity: '/src/assets/images/xevora_reel_city_1798365249117.jpg',
  reelNature: '/src/assets/images/xevora_reel_nature_1798365246093.jpg',
  postWorkspace: '/src/assets/images/xevora_post_workspace_1798365246918.jpg',
} as const;

export const REEL_POSTER_OPTIONS = [
  { label: 'City River Dusk', url: ASSETS.reelCity },
  { label: 'Emerald Tea Hills', url: ASSETS.reelNature },
  { label: 'Ocean Horizon', url: ASSETS.defaultCover },
  { label: 'Studio Desk', url: ASSETS.postWorkspace },
] as const;

export function getPairId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function buildHandle(name: string, uid: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 14);
  return slug ? `${slug}_${uid.slice(0, 4).toLowerCase()}` : `user_${uid.slice(0, 6).toLowerCase()}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'X';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 45) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function extractYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch?.[1]) {
        return `https://www.youtube.com/embed/${encodeURIComponent(shortsMatch[1])}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}
