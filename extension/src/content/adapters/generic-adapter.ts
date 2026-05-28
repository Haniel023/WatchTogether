import { BaseVideoAdapter } from "./base-adapter";

export class GenericAdapter extends BaseVideoAdapter {
  async attach(): Promise<void> {
    this.videoEl = await this.waitForVideo("video");
    this.attachNativeListeners();
    console.log("[WatchTogether] GenericAdapter attached to video element");
  }

  detach(): void {
    this.videoEl = null;
  }
}
