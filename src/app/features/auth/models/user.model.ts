export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  occupation: string | null;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export type RegisterData = LoginData & {
  name: string;
};
