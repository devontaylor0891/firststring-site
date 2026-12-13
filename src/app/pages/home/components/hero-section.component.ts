import { Component } from '@angular/core';
import { StoreBadgesComponent } from '../../../components/store-badges/store-badges.component';

@Component({
  selector: 'app-hero-section',
  standalone: true,
  imports: [StoreBadgesComponent],
  templateUrl: './hero-section.component.html',
  styleUrl: './hero-section.component.scss',
})
export class HeroSectionComponent {
  /** Smooth-scrolls to the Callups video in the Problem section (instant under reduced motion). */
  scrollToVideo(event: MouseEvent): void {
    const target = document.getElementById('see-it-happen');
    if (!target) return; // let the plain #see-it-happen link do its job
    event.preventDefault();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }
}
