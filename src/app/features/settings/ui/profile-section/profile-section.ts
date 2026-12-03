import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthStore } from '@core/stores/auth.store';
import {
  FIELD_CLASS,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '@features/settings/utils/settings.styles';
import { getInitials } from '@shared/utils/text.utils';

@Component({
  selector: 'app-profile-section',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './profile-section.html',
  styleUrl: './profile-section.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-5 shadow-sm backdrop-blur-sm',
  },
})
export class ProfileSection {
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder);

  protected readonly user = this.auth.user;
  protected readonly initials = computed(() =>
    getInitials(this.user()?.name ?? ''),
  );
  protected readonly isSaving = signal(false);

  protected readonly fieldClass = FIELD_CLASS;
  protected readonly primaryButton = PRIMARY_BUTTON;
  protected readonly secondaryButton = SECONDARY_BUTTON;

  protected readonly form = this.fb.nonNullable.group({
    name: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(255)],
    ],
    occupation: ['', Validators.maxLength(255)],
  });

  constructor() {
    this.resetForm();
  }

  protected resetForm(): void {
    const user = this.user();
    if (!user) return;

    // reset() also makes the form pristine
    this.form.reset({ name: user.name, occupation: user.occupation ?? '' });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || !this.form.dirty || this.isSaving()) return;

    const { name, occupation } = this.form.getRawValue();

    this.isSaving.set(true);
    const ok = await this.auth.updateProfile({
      name: name.trim(),
      occupation: occupation.trim() || null, // an empty text is saved as null
    });
    this.isSaving.set(false);

    if (ok) this.resetForm(); // shows what the server really saved
  }
}
