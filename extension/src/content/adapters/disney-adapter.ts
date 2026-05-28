import { BaseVideoAdapter } from "./base-adapter";

export class DisneyAdapter extends BaseVideoAdapter {
  async attach(): Promise<void> {
    // Disney+ uses a React-rendered video player; the <video> element appears after navigation
    this.videoEl = await this.waitForVideo("video", 20000);
    this.attachNativeListeners();
    console.log("[WatchTogether] DisneyAdapter attached");
  }

  detach(): void {
    this.videoEl = null;
  }
}
