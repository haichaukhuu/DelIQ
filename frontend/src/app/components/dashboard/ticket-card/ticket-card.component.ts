import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { TicketItem } from '../../../models/ticket.model';

const CARD_STAGGER_STEP_MS = 180;
const MIN_AI_PROCESSING_MS = 1500;
const MAX_AI_PROCESSING_MS = 4000;

@Component({
  selector: 'app-ticket-card',
  imports: [
    CommonModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatRadioModule,
    MatSelectModule,
  ],
  templateUrl: './ticket-card.component.html',
  styleUrl: './ticket-card.component.scss',
})
export class TicketCardComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  @Input({ required: true }) ticket!: TicketItem;
  @Input() staggerIndex = 0;
  @Input() isAiReady = false;
  @Input() remainingSlaSeconds?: number;
  @Input() isOpen = false;
  @Input() selectedRecommendation = 0;
  @Input() isRejectOpen = false;

  @Output() aiReady = new EventEmitter<void>();
  @Output() openToggle = new EventEmitter<void>();
  @Output() recommendationChange = new EventEmitter<number>();
  @Output() approve = new EventEmitter<void>();
  @Output() reject = new EventEmitter<string>();
  @Output() rejectToggle = new EventEmitter<void>();
  @Output() takeOwnership = new EventEmitter<void>();
  @Output() markResolved = new EventEmitter<void>();

  ngOnInit(): void {
    if (this.isAiReady || !isPlatformBrowser(this.platformId)) {
      return;
    }
    const randomProcessingMs = Math.floor(
      MIN_AI_PROCESSING_MS + Math.random() * (MAX_AI_PROCESSING_MS - MIN_AI_PROCESSING_MS)
    );
    const totalDelayMs = this.staggerDelayMs() + randomProcessingMs;
    const timerId = setTimeout(() => {
      this.aiReady.emit();
    }, totalDelayMs);
    this.destroyRef.onDestroy(() => clearTimeout(timerId));
  }

  staggerDelayMs(): number {
    return this.isAiReady ? 0 : this.staggerIndex * CARD_STAGGER_STEP_MS;
  }

  /**
   * Resolution options are only interactive for Path B (Amber) tickets awaiting approval.
   */
  isRecommendationDisabled(): boolean {
    return this.ticket.path !== 'B' || this.ticket.status !== 'Awaiting approval';
  }

  selectRecommendation(index: number): void {
    if (!this.isRecommendationDisabled()) {
      this.recommendationChange.emit(index);
    }
  }

  activeDraftMessage(): string {
    return (
      this.ticket.recs[this.selectedRecommendation]?.draft ||
      this.ticket.draft
    );
  }

  formatSlaCountdown(): string {
    const totalSeconds =
      this.remainingSlaSeconds ?? Math.max(0, Math.round(this.ticket.slaMinutes * 60));
    if (totalSeconds <= 0) {
      return '0m 00s (Breached)';
    }
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const paddedSeconds = String(seconds).padStart(2, '0');
    if (hours > 0) {
      const paddedMinutes = String(minutes).padStart(2, '0');
      return `${hours}h ${paddedMinutes}m ${paddedSeconds}s`;
    }
    return `${minutes}m ${paddedSeconds}s`;
  }
}
