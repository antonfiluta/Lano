import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  AuthResponse,
  LoginData,
  RegisterData,
  User,
} from '@features/auth/models/user.model';
import { environment } from '@env/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  public register(data: RegisterData) {
    return this.http.post<AuthResponse>(`${this.baseUrl}/register`, data);
  }

  public login(data: LoginData) {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, data);
  }

  public refresh() {
    return this.http.post<AuthResponse>(`${this.baseUrl}/refresh`, {});
  }

  public logout() {
    return this.http.post<void>(`${this.baseUrl}/logout`, {});
  }

  public me() {
    return this.http.get<User>(`${this.baseUrl}/me`);
  }
}
