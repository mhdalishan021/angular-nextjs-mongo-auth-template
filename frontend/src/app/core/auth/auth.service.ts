import { Injectable, inject, signal } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, catchError, map, of, tap } from "rxjs";
import { environment } from "../../../environments/environment";
import type { OtpPurpose, User } from "./auth.models";

/**
 * Single source of truth for auth state. Tokens live in httpOnly cookies
 * set by the backend — never store them in localStorage.
 */
@Injectable({ providedIn: "root" })
export class AuthService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/auth`;

  readonly currentUser = signal<User | null>(null);
  private sessionChecked = false;

  register(name: string, email: string, password: string) {
    return this.http.post<{ message: string; email: string; purpose: OtpPurpose }>(`${this.api}/register`, {
      name,
      email,
      password,
    });
  }

  login(email: string, password: string) {
    return this.http
      .post<{ user: User }>(`${this.api}/login`, { email, password })
      .pipe(tap((res) => this.currentUser.set(res.user)));
  }

  verifyOtp(email: string, code: string, purpose: OtpPurpose) {
    return this.http
      .post<{ message: string; user?: User }>(`${this.api}/otp/verify`, { email, code, purpose })
      .pipe(tap((res) => res.user && this.currentUser.set(res.user)));
  }

  resendOtp(email: string, purpose: OtpPurpose) {
    return this.http.post<{ message: string }>(`${this.api}/otp/resend`, { email, purpose });
  }

  forgotPassword(email: string) {
    return this.http.post<{ message: string }>(`${this.api}/forgot-password`, { email });
  }

  resetPassword(password: string) {
    return this.http.post<{ message: string }>(`${this.api}/reset-password`, { password });
  }

  logout() {
    return this.http.post(`${this.api}/logout`, {}).pipe(
      tap(() => this.currentUser.set(null)),
      catchError(() => {
        this.currentUser.set(null);
        return of(null);
      }),
    );
  }

  me(): Observable<User | null> {
    return this.http.get<{ user: User }>(`${this.api}/me`).pipe(
      map((res) => res.user),
      tap((user) => this.currentUser.set(user)),
      catchError(() => {
        this.currentUser.set(null);
        return of(null);
      }),
    );
  }

  /** Used by the route guard: check the session once, then reuse the signal. */
  ensureSession(): Observable<User | null> {
    if (this.sessionChecked) return of(this.currentUser());
    return this.me().pipe(tap(() => (this.sessionChecked = true)));
  }

  refresh(): Observable<unknown> {
    return this.http.post(`${this.api}/refresh`, {});
  }
}
