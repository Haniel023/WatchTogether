import { BaseVideoAdapter } from "./base-adapter";

export class AmazonAdapter extends BaseVideoAdapter {
  async attach(): Promise<void> {
    // Amazon Prime Video uses a custom player; the video element is inside #dv-web-player
    this.videoEl = await this.waitForVideo(
      "#dv-web-player video, .rendererContainer video, video",
      20000
    );
    this.attachNativeListeners();
    console.log("[WatchTogether] AmazonAdapter attached");
  }

  detach(): void {
    this.videoEl = null;
  }
}
