import { Component, input } from '@angular/core';

/**
 * One customer quote. Renders a self-contained card, so a list of them can be laid out as a
 * row or carousel by the parent without changing this component.
 *
 * variant="card"  : white card with a shadow, for placing on a page background.
 * variant="inset" : flat tinted panel, for placing inside another card.
 */
@Component({
  selector: 'app-testimonial',
  standalone: true,
  templateUrl: './testimonial.component.html',
  styleUrl: './testimonial.component.scss',
})
export class TestimonialComponent {
  readonly quote = input.required<string>();
  readonly name = input.required<string>();
  readonly team = input.required<string>();
  readonly label = input<string>();
  readonly imageUrl = input<string>();
  readonly variant = input<'card' | 'inset'>('card');
}
