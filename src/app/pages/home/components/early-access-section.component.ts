import { Component, AfterViewInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StoreBadgesComponent } from '../../../components/store-badges/store-badges.component';

const FB_URL = 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Ffirststringapp.com';
const SHARE_TEXT =
  'FirstString is a rec hockey app that fills open spots for you: when someone drops, the next player in line gets the offer. Free on iPhone and Android during the beta and for the rest of this season: https://firststringapp.com';

@Component({
  selector: 'app-early-access-section',
  standalone: true,
  imports: [RouterLink, StoreBadgesComponent],
  templateUrl: './early-access-section.component.html',
  styleUrl: './early-access-section.component.scss',
})
export class EarlyAccessSectionComponent implements AfterViewInit {
  copied = signal(false);

  ngAfterViewInit(): void {
    if (sessionStorage.getItem('scrollToDownload')) {
      sessionStorage.removeItem('scrollToDownload');
      setTimeout(() => {
        document.getElementById('early-access')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }

  shareOnFacebook(): void {
    window.open(FB_URL, '_blank', 'noopener,noreferrer,width=600,height=500');
  }

  copyShareMessage(): void {
    navigator.clipboard.writeText(SHARE_TEXT).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    });
  }
}
