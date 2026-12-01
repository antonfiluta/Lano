import { inject, Injectable } from '@angular/core';
import { AuthRepository } from '@core/repositories/auth.repository';
import { AuthResponse } from '@features/auth/models/user.model';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthSessionService {
  private readonly authRepo = inject(AuthRepository);

  private token: string | null = null;
  private inflight: Promise<AuthResponse> | null = null;

  public get accessToken(): string | null {
    return this.token;
  }

  public setAccessToken(token: string | null): void {
    this.token = token;
  }

  public refresh(): Promise<AuthResponse> {
    this.inflight ??= firstValueFrom(this.authRepo.refresh())
      .then((response) => {
        this.token = response.accessToken;
        return response;
      })
      .catch((error: unknown) => {
        this.token = null;
        throw error;
      })
      .finally(() => {
        this.inflight = null;
      });

    return this.inflight;
  }

  public async refreshIfStale(usedToken: string | null): Promise<string> {
    if (this.token && this.token !== usedToken) return this.token;
    return (await this.refresh()).accessToken;
  }
}
