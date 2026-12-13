import { Component } from '@angular/core';
import { VideoCardComponent } from '../../../shared/video-card/video-card.component';
import { CALLUPS_VIDEO } from '../../../shared/video-card/explainer-videos';

@Component({
  selector: 'app-problem-section',
  standalone: true,
  imports: [VideoCardComponent],
  templateUrl: './problem-section.component.html',
  styleUrl: './problem-section.component.scss',
})
export class ProblemSectionComponent {
  protected readonly video = CALLUPS_VIDEO;
}
