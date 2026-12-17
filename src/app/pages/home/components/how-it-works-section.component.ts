import { Component } from '@angular/core';

interface Step {
  number: number;
  title: string;
  description: string;
}

@Component({
  selector: 'app-how-it-works-section',
  standalone: true,
  templateUrl: './how-it-works-section.component.html',
  styleUrl: './how-it-works-section.component.scss',
})
export class HowItWorksSectionComponent {
  readonly steps: Step[] = [
    {
      number: 1,
      title: 'Set your strings',
      description:
        'Put each player on 1st, 2nd or 3rd string: regulars, subs and spares. Your regulars always come first, and you control the order.',
    },
    {
      number: 2,
      title: 'Windows open automatically',
      description:
        'RSVP windows open by string: 1st string first, then 2nd, then 3rd. Nobody gets in before their window opens.',
    },
    {
      number: 3,
      title: 'Callups fire on drops',
      description:
        'When someone drops, the next player in line gets the offer and has two hours to confirm. Late at night, the offer waits until morning and the clock pauses.',
    },
    {
      number: 4,
      title: 'Reminders close the loop',
      description:
        '30 minutes before a callup expires, the player gets a reminder. If they confirm, great. If not, the next person is up automatically.',
    },
    {
      number: 5,
      title: 'Nudge the fence-sitters',
      description:
        'One tap nudges anyone who hasn\'t answered, by position or all at once. Each player has a cooldown, so no one gets spammed.',
    },
    {
      number: 6,
      title: 'Override anytime',
      description:
        'Need to confirm someone yourself? One tap from the attendance screen. FirstString updates the counts and the waitlist for you.',
    },
  ];
}
