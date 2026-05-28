// Minimal YouTube iframe API types for use in module context

interface YTPlayer {
  loadVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
}

interface YTPlayerOptions {
  videoId?: string;
  playerVars?: {
    controls?: number;
    disablekb?: number;
    modestbranding?: number;
    rel?: number;
    [key: string]: unknown;
  };
  events?: {
    onReady?: () => void;
    onStateChange?: (e: { data: number }) => void;
  };
}

interface YTNamespace {
  Player: new (elementId: string, options: YTPlayerOptions) => YTPlayer;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

interface Window {
  YT: YTNamespace;
  onYouTubeIframeAPIReady: () => void;
}
