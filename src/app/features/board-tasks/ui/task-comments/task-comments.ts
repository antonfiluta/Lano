import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { AuthStore } from '@core/stores/auth.store';
import { CommentsStore } from '@core/stores/comments.store';
import { TaskComment } from '@features/board-tasks/models/comments.models';
import { can } from '@features/board-tasks/utils/board-permissions';
import { BoardRole } from '@features/boards-overview/models/board.models';
import { getInitials } from '@shared/utils/text.utils';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-task-comments',
  imports: [DatePipe, ConfirmDialogModule],
  providers: [CommentsStore, ConfirmationService], // a NEW store for every task
  templateUrl: './task-comments.html',
  styleUrl: './task-comments.css',
})
export class TaskComments implements OnInit {
  public readonly boardId = input.required<string>();
  public readonly taskId = input.required<string>();
  public readonly role = input<BoardRole | null>(null);

  protected readonly store = inject(CommentsStore);
  private readonly authStore = inject(AuthStore);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly draft = signal('');
  protected readonly editingId = signal<string | null>(null);
  protected readonly editDraft = signal('');

  protected readonly items = computed(() => {
    const myId = this.authStore.user()?.id ?? null;
    const role = this.role();

    return this.store.comments().map((comment) => {
      const isMine = comment.authorId === myId;
      return {
        comment,
        initials: getInitials(comment.authorName),
        isMine,
        canDelete: isMine || can(role, 'comment:deleteAny'),
        edited: comment.updatedAt !== comment.createdAt,
      };
    });
  });

  ngOnInit(): void {
    void this.store.load(this.boardId(), this.taskId());
  }

  protected async send(): Promise<void> {
    const content = this.draft().trim();
    if (!content || this.store.isSaving()) return;

    if (await this.store.add(content)) this.draft.set('');
  }

  protected startEdit(comment: TaskComment): void {
    this.editingId.set(comment.id);
    this.editDraft.set(comment.content);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected async saveEdit(commentId: string): Promise<void> {
    const content = this.editDraft().trim();
    if (!content || this.store.isSaving()) return;

    if (await this.store.edit(commentId, content)) this.editingId.set(null);
  }

  protected confirmDelete(comment: TaskComment): void {
    this.confirmation.confirm({
      header: 'Delete comment',
      message: 'Delete this comment?',
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Delete', severity: 'danger' },
      accept: () => {
        void this.store.remove(comment.id);
      },
    });
  }
}
