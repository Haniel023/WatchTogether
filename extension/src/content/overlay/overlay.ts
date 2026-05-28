export function injectOverlay(roomId: string, onLeave: () => void): () => void {
  const existing = document.getElementById("wt-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "wt-overlay";
  overlay.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 99999;
    background: rgba(15, 15, 19, 0.92);
    border: 1px solid rgba(99, 102, 241, 0.4);
    border-radius: 12px;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 13px;
    color: #e2e2f0;
    backdrop-filter: blur(8px);
    box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    cursor: default;
    user-select: none;
  `;

  const badge = document.createElement("span");
  badge.style.cssText = "color: #818cf8; font-size: 16px;";
  badge.textContent = "🎬";

  const info = document.createElement("span");
  info.id = "wt-overlay-info";
  info.textContent = `WatchTogether · ${roomId}`;
  info.style.color = "#a5b4fc";
  info.style.fontWeight = "500";

  const leaveBtn = document.createElement("button");
  leaveBtn.textContent = "✕";
  leaveBtn.style.cssText = `
    background: none;
    border: 1px solid rgba(239,68,68,0.4);
    color: #f87171;
    border-radius: 6px;
    padding: 2px 7px;
    cursor: pointer;
    font-size: 12px;
  `;
  leaveBtn.onclick = () => {
    overlay.remove();
    onLeave();
  };

  overlay.appendChild(badge);
  overlay.appendChild(info);
  overlay.appendChild(leaveBtn);
  document.body.appendChild(overlay);

  return () => overlay.remove();
}

export function updateOverlayViewerCount(count: number): void {
  const info = document.getElementById("wt-overlay-info");
  if (info) {
    const parts = info.textContent?.split("·") ?? [];
    const roomPart = parts[1]?.trim() ?? "";
    info.textContent = `WatchTogether · ${roomPart} · ${count} watching`;
  }
}
