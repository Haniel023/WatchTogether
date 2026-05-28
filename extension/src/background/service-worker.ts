import { STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID } from "../shared/constants";
import type { StorageData } from "../shared/types";

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log("[WatchTogether] Extension installed");
});

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_STORAGE") {
    chrome.storage.local.get(
      [STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID],
      (result: StorageData) => sendResponse(result)
    );
    return true; // Keep channel open for async response
  }

  if (message.type === "SET_STORAGE") {
    chrome.storage.local.set(message.data, () => sendResponse({ ok: true }));
    return true;
  }

  if (message.type === "CLEAR_STORAGE") {
    chrome.storage.local.remove(
      [STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID],
      () => sendResponse({ ok: true })
    );
    return true;
  }
});

export {};
