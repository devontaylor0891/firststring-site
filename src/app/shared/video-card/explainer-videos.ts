import type { VideoCardAccent } from './video-card.component';

/** One self-hosted explainer video (files live in public/videos). */
export interface ExplainerVideo {
  src: string;
  poster: string;
  title: string;
  duration: string;
  caption: string;
  captionsSrc: string;
  accent: VideoCardAccent;
}

export const CALLUPS_VIDEO: ExplainerVideo = {
  src: 'videos/callups-4x5.mp4',
  poster: 'videos/callups-poster.jpg',
  title: 'Open spots fill themselves',
  duration: '0:50',
  caption: 'How a dropped spot gets filled, start to finish. Works with the sound off.',
  captionsSrc: 'videos/callups.vtt',
  accent: 'gold',
};

export const ROSTER_NUMBERS_VIDEO: ExplainerVideo = {
  src: 'videos/roster-numbers-4x5.mp4',
  poster: 'videos/roster-numbers-poster.jpg',
  title: 'Right-sized rosters',
  duration: '0:42',
  caption:
    'Regulars first, backups up to your ideal, nobody past your max. Works with the sound off.',
  captionsSrc: 'videos/roster-numbers.vtt',
  accent: 'green',
};
