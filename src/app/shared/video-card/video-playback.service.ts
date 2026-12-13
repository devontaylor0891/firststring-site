import { Injectable } from '@angular/core';

/** Keeps one explainer video playing at a time: starting one pauses whichever was playing. */
@Injectable({ providedIn: 'root' })
export class VideoPlaybackService {
  private current: HTMLVideoElement | null = null;

  claim(video: HTMLVideoElement): void {
    if (this.current && this.current !== video) {
      this.current.pause();
    }
    this.current = video;
  }

  release(video: HTMLVideoElement): void {
    if (this.current === video) {
      this.current = null;
    }
  }
}
