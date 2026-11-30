import { Component } from '@angular/core';
import { StoreBadgesComponent } from '../../components/store-badges/store-badges.component';
import { TestimonialComponent } from '../../shared/testimonial/testimonial.component';
import { FEATURED_TESTIMONIAL } from '../../data/testimonials';
import { PricingFaqComponent } from './components/pricing-faq.component';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [StoreBadgesComponent, TestimonialComponent, PricingFaqComponent],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss',
})
export class PricingComponent {
  readonly testimonial = FEATURED_TESTIMONIAL;
}
