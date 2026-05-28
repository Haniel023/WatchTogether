import { detectSite } from "../shared/types";
import { STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID, SERVER_URL } from "../shared/constants";
import { GenericAdapter } from "./adapters/generic-adapter";
import { NetflixAdapter } from "./adapters/netflix-adapter";
import { DisneyAdapter } from "./adapters/disney-adapter";
import { AmazonAdapter } from "./adapters/amazon-adapter";
import { YouTubeAdapter } from "./adapters/youtube-adapter";
import { SocketBridge } from "./socket-bridge";
import { injectOverlay, updateOverlayViewerCount } from "./overlay/overlay";
import type { BaseVideoAdapter } from "./adapters/base-adapter";

let bridge: SocketBridge | null = null;
let removeOverlay: (() => void) | null = null;

async function init() {
  // Read stored room info
  const stored = await new Promise<{ wt_roomId?: string; wt_displayName?: string; wt_viewerId?: string }>(
    (resolve) => chrome.storage.local.get(
      [STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID],
      resolve
    )
  );

  const roomId = stored.wt_roomId;
  const displayName = stored.wt_displayName ?? "Viewer";

  if (!roomId) {
    console.log("[WatchTogether] No active room, content script idle");
    return;
  }

  const site = detectSite(window.location.href);
  let adapter: BaseVideoAdapter;

  switch (site) {
    case "netflix":
      adapter = new NetflixAdapter();
      break;
    case "disney":
      adapter = new DisneyAdapter();
      break;
    case "amazon":
      adapter = new AmazonAdapter();
      break;
    case "youtube":
      adapter = new YouTubeAdapter();
      break;
    default:
      adapter = new GenericAdapter();
  }

  console.log(`[WatchTogether] Attaching ${site} adapter for room ${roomId}`);

  try {
    await adapter.attach();
  } catch (e) {
    console.error("[WatchTogether] Failed to attach adapter:", e);
    return;
  }

  bridge = new SocketBridge(SERVER_URL, roomId, displayName, adapter);
  bridge.connect();

  removeOverlay = injectOverlay(roomId, () => {
    bridge?.disconnect();
    bridge = null;
    chrome.storage.local.remove([STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID]);
  });

  // Listen for viewer count updates from the socket
  // (This is simplified — in a full implementation you'd subscribe to room:viewer-joined/left events)
  console.log("[WatchTogether] Content script initialized for room:", roomId);
}

// Run on page load
init().catch(console.error);

// Re-init when Chrome storage changes (user joined a room via popup)
chrome.storage.onChanged.addListener((changes) => {
  if (changes[STORAGE_ROOM_ID]) {
    // New room ID set — tear down existing bridge and re-init
    bridge?.disconnect();
    bridge = null;
    removeOverlay?.();
    removeOverlay = null;
    if (changes[STORAGE_ROOM_ID].newValue) {
      init().catch(console.error);
    }
  }
});
