import { BaseVideoAdapter } from "./base-adapter";

export class NetflixAdapter extends BaseVideoAdapter {
  async attach(): Promise<void> {
    // Netflix renders a single <video> element inside its player container
    this.videoEl = await this.waitForVideo("video");
    this.attachNativeListeners();
    console.log("[WatchTogether] NetflixAdapter attached");
  }

  detach(): void {
    this.videoEl = null;
  }

  // Netflix's player is SPA-based; re-attach if video element gets replaced
  private reattachObserver: MutationObserver | null = null;

  async attachWithReconnect(): Promise<void> {
    await this.attach();
    this.reattachObserver = new MutationObserver(async () => {
      const currentEl = document.querySelector<HTMLVideoElement>("video");
      if (currentEl && currentEl !== this.videoEl) {
        console.log("[WatchTogether] Netflix video element changed, re-attaching");
        this.videoEl = currentEl;
        this.attachNativeListeners();
      }
    });
    this.reattachObserver.observe(document.body, { childList: true, subtree: true });
  }

  detachWithReconnect(): void {
    this.reattachObserver?.disconnect();
    this.detach();
  }
}
