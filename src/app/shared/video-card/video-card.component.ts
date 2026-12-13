import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { VideoPlaybackService } from './video-playback.service';

export type VideoCardAccent = 'gold' | 'green';

/**
 * A self-hosted explainer video. Until it's clicked it is only a poster image inside a button,
 * so the page downloads nothing but the poster. The click swaps in a <video> of the same size
 * and starts it.
 */
@Component({
  selector: 'app-video-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './video-card.component.html',
  styleUrl: './video-card.component.scss',
  host: {
    // `title` is an input here. A static title="…" would otherwise also stay on the host
    // element and show as a browser tooltip over the whole card.
    '[attr.title]': 'null',
  },
})
export class VideoCardComponent {
  readonly src = input.required<string>();
  readonly poster = input.required<string>();
  readonly title = input.required<string>();
  /** Shown on the poster, e.g. "0:50". */
  readonly duration = input.required<string>();
  readonly caption = input.required<string>();
  readonly captionsSrc = input<string>();
  /** Play-button colour. */
  readonly accent = input<VideoCardAccent>('gold');

  protected readonly started = signal(false);

  private readonly player = viewChild<ElementRef<HTMLVideoElement>>('player');
  private readonly playback = inject(VideoPlaybackService);
  private readonly injector = inject(Injector);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      const video = this.player()?.nativeElement;
      if (video) this.playback.release(video);
    });
  }

  protected start(): void {
    this.started.set(true);
    // `autoplay` covers most browsers. Calling play() while the click is still the active
    // gesture also lets iOS Safari start it with sound. The button the viewer clicked is
    // gone now, so keyboard focus moves to the player's controls.
    afterNextRender(
      () => {
        const video = this.player()?.nativeElement;
        if (!video) return;
        video.focus({ preventScroll: true });
        video.play().catch(() => {
          // Blocked or interrupted: the controls are showing, so the viewer can press play.
        });
      },
      { injector: this.injector },
    );
  }

  protected onPlay(video: HTMLVideoElement): void {
    this.playback.claim(video);
  }
}
