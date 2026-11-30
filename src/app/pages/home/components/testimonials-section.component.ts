import { Component } from '@angular/core';
import { TESTIMONIALS } from '../../../data/testimonials';
import { TestimonialComponent } from '../../../shared/testimonial/testimonial.component';

@Component({
  selector: 'app-testimonials-section',
  standalone: true,
  imports: [TestimonialComponent],
  templateUrl: './testimonials-section.component.html',
  styleUrl: './testimonials-section.component.scss',
})
export class TestimonialsSectionComponent {
  readonly testimonials = TESTIMONIALS;
}
