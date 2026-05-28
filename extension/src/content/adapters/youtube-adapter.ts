import { BaseVideoAdapter } from "./base-adapter";

export class YouTubeAdapter extends BaseVideoAdapter {
  async attach(): Promise<void> {
    // YouTube's video element is inside #movie_player
    this.videoEl = await this.waitForVideo("#movie_player video, video");
    this.attachNativeListeners();
    console.log("[WatchTogether] YouTubeAdapter attached");
  }

  detach(): void {
    this.videoEl = null;
  }
}
