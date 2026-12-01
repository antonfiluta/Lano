import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { AuthStore } from '@core/stores/auth.store';
import { BoardStore } from '@core/stores/board.store';
import { MembersStore } from '@core/stores/members.store';
import { BoardMember } from '@features/board-tasks/models/members.models';
import { can } from '@features/board-tasks/utils/board-permissions';
import { BoardRole } from '@features/boards-overview/models/board.models';
import { getInitials } from '@shared/utils/text.utils';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';

@Component({
  selector: 'app-board-members',
  imports: [DialogModule, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './board-members.html',
  styleUrl: './board-members.css',
})
export class BoardMembers implements OnInit {
  public readonly boardId = input.required<string>();

  protected readonly store = inject(MembersStore);
  private readonly boardStore = inject(BoardStore);
  private readonly authStore = inject(AuthStore);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly open = signal(false);
  protected readonly email = signal('');

  // My role comes from the dashboard data (null until it is loaded)
  protected readonly myRole = computed<BoardRole | null>(
    () =>
      this.boardStore.boards().find((board) => board.id === this.boardId())
        ?.role ?? null,
  );
  protected readonly canInvite = computed(() =>
    can(this.myRole(), 'member:invite'),
  );

  // All the "may I do this?" decisions are made here, so the template stays simple
  protected readonly rows = computed(() => {
    const role = this.myRole();
    const myId = this.authStore.user()?.id ?? null;

    return this.store.members().map((member) => {
      const isMe = member.userId === myId;
      return {
        member,
        isMe,
        initials: getInitials(member.name),
        canChangeRole:
          can(role, 'member:changeRole') && member.role !== 'owner',
        canTransfer: can(role, 'board:transferOwnership') && !isMe,
        canRemove:
          !isMe &&
          member.role !== 'owner' &&
          can(role, 'member:remove', { targetRole: member.role }),
        canLeave: isMe && member.role !== 'owner',
      };
    });
  });

  ngOnInit(): void {
    void this.store.load(this.boardId());
  }

  protected invite(event: Event): void {
    event.preventDefault();
    const email = this.email().trim();
    if (!email) return;

    void this.store.invite(this.boardId(), email).then((ok) => {
      if (ok) this.email.set('');
    });
  }

  protected onRoleChange(member: BoardMember, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const role = select.value;
    if (role !== 'moderator' && role !== 'member') return;

    void this.store
      .changeRole(this.boardId(), member.userId, role)
      .then((ok) => {
        if (!ok) select.value = member.role; // the server said no: show the old value again
      });
  }

  protected confirmRemove(member: BoardMember): void {
    this.confirmation.confirm({
      header: 'Remove member',
      message: `Remove ${member.name} from this board? Their tasks will become unassigned.`,
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Remove', severity: 'danger' },
      accept: () => {
        void this.store.removeMember(this.boardId(), member.userId);
      },
    });
  }

  protected confirmTransfer(member: BoardMember): void {
    this.confirmation.confirm({
      header: 'Transfer ownership',
      message: `Make ${member.name} the owner? You will become a moderator and cannot undo this yourself.`,
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Transfer', severity: 'danger' },
      accept: () => {
        void this.store.transferOwnership(this.boardId(), member.userId);
      },
    });
  }

  protected confirmLeave(): void {
    this.confirmation.confirm({
      header: 'Leave board',
      message:
        'Leave this board? You will lose access to it. Your tasks will become unassigned.',
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Leave', severity: 'danger' },
      accept: () => {
        this.open.set(false);
        void this.store.leave(this.boardId());
      },
    });
  }
}
