import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StoreBadgesComponent } from '../../components/store-badges/store-badges.component';

interface FeatureRow {
  id: string;
  title: string;
  label: string;
  detail: string;
}

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [RouterLink, StoreBadgesComponent],
  templateUrl: './features.component.html',
  styleUrl: './features.component.scss',
})
export class FeaturesComponent {
  // Order follows the brand guide: callups and strings lead; scheduling and calendars support.
  features: FeatureRow[] = [
    {
      id: 'feature-callups',
      title: 'Open spots fill themselves',
      label: 'Why FirstString exists',
      detail:
        'When someone drops, the next player in line gets the offer and has two hours to confirm. Late at night, the offer waits until morning and the clock pauses. No answer? The spot moves to the next person automatically. Need to step in? One tap from the attendance screen and FirstString adjusts.',
    },
    {
      id: 'feature-strings',
      title: 'Regulars, subs and spares',
      label: 'Your callup order, built in',
      detail:
        'Put each player on 1st, 2nd or 3rd string. When a spot opens up, FirstString works down the list for you: it offers the spot to the next player in line, gives them time to confirm, then moves on if they don\'t answer. Your regulars always come first.',
    },
    {
      id: 'feature-lineup',
      title: 'See who\'s in before game day',
      label: 'Know before you go',
      detail:
        'Every RSVP lands in your lineup view. You can see at a glance who\'s confirmed, who\'s out, and who still hasn\'t responded. Show up to the rink knowing exactly what you\'re working with, not finding out when you get there.',
    },
    {
      id: 'feature-reminders',
      title: 'Reminders that send themselves',
      label: 'Set it up once',
      detail:
        'FirstString automatically sends game reminders to your players and collects their RSVPs with no action required from you. Set it up once and it runs all season. No more group texts, no more chasing down replies the night before a game.',
    },
    {
      id: 'feature-roster',
      title: 'Everyone in one place',
      label: 'Your team, organized',
      detail:
        'Add your players once and you\'re done. Names, positions, phone numbers, email. All stored in the app. No more scrolling through your contacts or digging through last season\'s spreadsheet.',
    },
    {
      id: 'feature-schedule',
      title: 'Build your schedule in minutes',
      label: 'Your season, sorted',
      detail:
        'Set up your full season schedule fast: dates, times, locations, opponents. Share it with your team instantly. When something changes, update it once and everyone gets notified automatically.',
    },
    {
      id: 'feature-calendar',
      title: 'Games in their calendars',
      label: 'Calendar import',
      detail:
        'Players can import games into their online calendars. Tap the calendar icon on a game to add it to Google Calendar, or download it for Apple Calendar, Outlook and others. No more "what time is the game again?" texts at 7am.',
    },
  ];

  scrollToFeature(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
