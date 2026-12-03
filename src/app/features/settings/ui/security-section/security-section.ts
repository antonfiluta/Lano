import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { AuthStore } from '@core/stores/auth.store';
import {
  FIELD_CLASS,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '@features/settings/utils/settings.styles';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

// The group is invalid until the two new passwords are the same
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const next = group.get('newPassword')?.value;
  const repeat = group.get('confirmPassword')?.value;
  return next === repeat ? null : { mismatch: true };
}

@Component({
  selector: 'app-security-section',
  imports: [ReactiveFormsModule, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './security-section.html',
  styleUrl: './security-section.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-5 shadow-sm backdrop-blur-sm',
  },
})
export class SecuritySection {
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly isSaving = signal(false);
  protected readonly showPasswords = signal(false);

  protected readonly fieldClass = FIELD_CLASS;
  protected readonly primaryButton = PRIMARY_BUTTON;
  protected readonly secondaryButton = SECONDARY_BUTTON;

  protected readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.maxLength(128),
        ],
      ],
      confirmPassword: ['', Validators.required],
    },
    { validators: [passwordsMatch] },
  );

  protected async changePassword(): Promise<void> {
    if (this.form.invalid || this.isSaving()) return;

    const { currentPassword, newPassword } = this.form.getRawValue();

    this.isSaving.set(true);
    const ok = await this.auth.changePassword({ currentPassword, newPassword });
    this.isSaving.set(false);

    if (ok) this.form.reset();
  }

  protected confirmLogoutAll(): void {
    this.confirmation.confirm({
      header: 'Sign out everywhere',
      message: 'You will be signed out on this and on every other device.',
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Sign out everywhere', severity: 'danger' },
      accept: () => {
        void this.auth.logoutAll();
      },
    });
  }
}
