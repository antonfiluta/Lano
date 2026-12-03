import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import { UpdateProfileData, User } from '@features/auth/models/user.model';

@Service()
export class UserRepository {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users/me`;

  public updateProfile(data: UpdateProfileData) {
    return this.http.patch<User>(this.url, data);
  }

  public deleteAccount(password: string) {
    return this.http.delete<void>(this.url, { body: { password } });
  }
}
