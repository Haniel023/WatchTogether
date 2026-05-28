export const SERVER_URL =
  typeof chrome !== "undefined" && chrome.runtime?.id
    ? "https://watchtogether.app"  // Production URL (update when deployed)
    : "http://localhost:3000";

// Storage keys
export const STORAGE_ROOM_ID = "wt_roomId";
export const STORAGE_VIEWER_ID = "wt_viewerId";
export const STORAGE_DISPLAY_NAME = "wt_displayName";
