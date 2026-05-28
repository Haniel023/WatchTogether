type EventName = "play" | "pause" | "seek";
type EventListener = (positionMs: number) => void;

export abstract class BaseVideoAdapter {
  protected listeners: Map<EventName, EventListener[]> = new Map();
  protected videoEl: HTMLVideoElement | null = null;
  protected suppressEvents = false;

  abstract attach(): Promise<void>;
  abstract detach(): void;

  on(event: EventName, listener: EventListener): void {
    const list = this.listeners.get(event) ?? [];
    list.push(listener);
    this.listeners.set(event, list);
  }

  protected emit(event: EventName, positionMs: number): void {
    if (this.suppressEvents) return;
    (this.listeners.get(event) ?? []).forEach((fn) => fn(positionMs));
  }

  play(positionMs: number): void {
    const el = this.videoEl;
    if (!el) return;
    this.suppressEvents = true;
    el.currentTime = positionMs / 1000;
    el.play().catch(() => {});
    setTimeout(() => { this.suppressEvents = false; }, 300);
  }

  pause(positionMs: number): void {
    const el = this.videoEl;
    if (!el) return;
    this.suppressEvents = true;
    el.pause();
    el.currentTime = positionMs / 1000;
    setTimeout(() => { this.suppressEvents = false; }, 300);
  }

  seek(positionMs: number): void {
    const el = this.videoEl;
    if (!el) return;
    this.suppressEvents = true;
    el.currentTime = positionMs / 1000;
    setTimeout(() => { this.suppressEvents = false; }, 300);
  }

  getCurrentPositionMs(): number {
    return (this.videoEl?.currentTime ?? 0) * 1000;
  }

  isPlaying(): boolean {
    const el = this.videoEl;
    if (!el) return false;
    return !el.paused && !el.ended && el.readyState > 2;
  }

  protected attachNativeListeners(): void {
    const el = this.videoEl;
    if (!el) return;

    let lastSeekTime = 0;

    el.addEventListener("play", () => {
      this.emit("play", el.currentTime * 1000);
    });

    el.addEventListener("pause", () => {
      // Distinguish pause from seek: if a seek happened within 100ms, skip the pause event
      if (Date.now() - lastSeekTime < 100) return;
      this.emit("pause", el.currentTime * 1000);
    });

    el.addEventListener("seeked", () => {
      lastSeekTime = Date.now();
      this.emit("seek", el.currentTime * 1000);
    });
  }

  // Wait for a video element to appear in the DOM (SPAs load it asynchronously)
  protected waitForVideo(selector: string, timeout = 15000): Promise<HTMLVideoElement> {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLVideoElement>(selector);
      if (existing) { resolve(existing); return; }

      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Video element not found within ${timeout}ms`));
      }, timeout);

      const observer = new MutationObserver(() => {
        const el = document.querySelector<HTMLVideoElement>(selector);
        if (el) {
          clearTimeout(timer);
          observer.disconnect();
          resolve(el);
        }
      });

      observer.observe(document.body, { childList: true, subtree: true });
    });
  }
}
