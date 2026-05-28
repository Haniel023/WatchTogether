export interface StorageData {
  wt_roomId?: string;
  wt_viewerId?: string;
  wt_displayName?: string;
}

export type SiteType = "netflix" | "disney" | "youtube" | "amazon" | "hulu" | "generic";

export function detectSite(url: string): SiteType {
  if (url.includes("netflix.com")) return "netflix";
  if (url.includes("disneyplus.com")) return "disney";
  if (url.includes("youtube.com")) return "youtube";
  if (url.includes("primevideo.com") || url.includes("amazon.com/video")) return "amazon";
  if (url.includes("hulu.com")) return "hulu";
  return "generic";
}
