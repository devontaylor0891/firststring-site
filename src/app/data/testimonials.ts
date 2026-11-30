export interface Testimonial {
  /** Shown exactly as the customer wrote it. Don't edit the wording. */
  quote: string;
  name: string;
  team: string;
  /** Small pill under the name, e.g. "Beta tester". */
  label?: string;
  /** Optional headshot. Decorative, so it gets empty alt text. */
  imageUrl?: string;
}

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote:
      "All has been good with the app so far! The boys are loving it. Thanks for doing this, it's been a huge help!",
    name: 'Jory',
    team: 'Moosomin Mustangs',
    label: 'Beta tester',
  },
];

/** The one shown next to the pricing CTA. */
export const FEATURED_TESTIMONIAL: Testimonial = TESTIMONIALS[0];
