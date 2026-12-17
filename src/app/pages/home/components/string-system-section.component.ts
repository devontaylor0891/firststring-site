import { Component } from '@angular/core';
import { NgClass } from '@angular/common';

interface Tier {
  badge: string;
  title: string;
  description: string;
  modifier: string;
}

@Component({
  selector: 'app-string-system-section',
  standalone: true,
  imports: [NgClass],
  templateUrl: './string-system-section.component.html',
  styleUrl: './string-system-section.component.scss',
})
export class StringSystemSectionComponent {
  readonly tiers: Tier[] = [
    {
      badge: '1st string',
      title: 'Regulars',
      description:
        'Regulars hear about every game first and can answer any time. Until the subs\' window opens, the spots are theirs.',
      modifier: 'first',
    },
    {
      badge: '2nd string',
      title: 'Subs',
      description:
        'Subs can answer once their window opens, a set number of hours before the game, if spots are left. When someone drops, the spot goes to the next player on the waitlist: regulars first, then subs.',
      modifier: 'second',
    },
    {
      badge: '3rd string',
      title: 'Spares',
      description:
        'Spares\' window opens last, closer to game time, and they only hear about the game if regulars and subs haven\'t filled it. Good for occasional players or anyone working their way into a regular spot.',
      modifier: 'third',
    },
  ];
}
