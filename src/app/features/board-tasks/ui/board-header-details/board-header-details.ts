import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter, map } from 'rxjs';

import { BoardStore } from '@core/stores/board.store';
import {
  DEFAULT_ICON,
  ICON_OPTIONS,
} from '@features/board-tasks/utils/board-layout.constants';
import { can } from '@features/board-tasks/utils/board-permissions';
import {
  BoardUpdates,
  BoardViewModel,
} from '@features/boards-overview/models/board.models';
import { PrimeButton } from '@shared/ui/prime-button/prime-button';
import { PopoverModule } from 'primeng/popover';

@Component({
  selector: 'app-board-header-details',
  imports: [PopoverModule, FormsModule, ReactiveFormsModule, PrimeButton],
  templateUrl: './board-header-details.html',
  styleUrl: './board-header-details.css',
})
export class BoardHeaderDetails {
  public readonly board = input.required<BoardViewModel>();

  private readonly boardStore = inject(BoardStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  // Members can read the header, but only a moderator or the owner can change it
  protected readonly canEdit = computed(() =>
    can(this.board().role, 'board:update'),
  );

  protected readonly editForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(255)]],
    description: ['', Validators.maxLength(10000)],
  });

  protected readonly iconFilter = signal('');
  protected readonly iconOptions = computed(() => {
    const query = this.iconFilter().trim().toLowerCase();
    return ICON_OPTIONS.filter((icon) => icon.includes(query));
  });

  constructor() {
    this.syncFormWithBoard();
    this.setupAutosave();
    // Do not lose a change that is still waiting for the debounce
    this.destroyRef.onDestroy(() => this.saveNow());
  }

  protected pickRandomIcon(): void {
    const others = ICON_OPTIONS.filter((icon) => icon !== this.board().icon);
    this.updateIcon(others[Math.floor(Math.random() * others.length)]);
  }

  protected resetToDefaultIcon(): void {
    this.updateIcon(DEFAULT_ICON);
  }

  protected pickIcon(icon: string): void {
    this.updateIcon(icon);
  }

  // A cleared title is not saved. When the user leaves the field, the old title comes back.
  protected restoreEmptyTitle(): void {
    const title = this.editForm.controls.title;
    if (title.value.trim() === '') {
      title.setValue(this.board().title, { emitEvent: false });
    }
  }

  private updateIcon(icon: string): void {
    if (
      !this.canEdit() ||
      icon === this.board().icon ||
      this.boardStore.isLoading()
    )
      return;
    void this.boardStore.updateBoard(this.board().id, { icon });
  }

  // Only the fields that really changed. `null` = nothing to save.
  private diff(): BoardUpdates | null {
    const { title, description } = this.editForm.getRawValue();
    const board = this.board();
    const updates: BoardUpdates = {};

    if (title.trim() !== board.title) updates.title = title.trim();
    if (description.trim() !== board.description)
      updates.description = description.trim();

    return Object.keys(updates).length > 0 ? updates : null;
  }

  private saveNow(): void {
    if (!this.canEdit() || !this.editForm.valid || !this.editForm.dirty) return;

    const updates = this.diff();
    if (updates) void this.boardStore.updateBoard(this.board().id, updates);
  }

  private syncFormWithBoard(): void {
    toObservable(this.board)
      .pipe(
        distinctUntilChanged((a, b) => a.id === b.id),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((board) => {
        // reset() also makes the form pristine, so loading never triggers a save
        this.editForm.reset({
          title: board.title,
          description: board.description,
        });
      });
  }

  private setupAutosave(): void {
    this.editForm.valueChanges
      .pipe(
        debounceTime(800),
        filter(
          () => this.canEdit() && this.editForm.valid && this.editForm.dirty,
        ),
        map(() => this.diff()),
        filter((updates): updates is BoardUpdates => updates !== null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((updates) => {
        void this.boardStore.updateBoard(this.board().id, updates);
      });
  }
}
