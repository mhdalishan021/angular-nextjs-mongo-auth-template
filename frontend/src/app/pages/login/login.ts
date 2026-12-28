import { Component, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorCode, apiErrorMessage } from "../../core/auth/api-error";

@Component({
  selector: "app-login",
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h1 class="auth-title">Login</h1>
      <p class="auth-subtitle">Welcome back.</p>
      @if (error()) { <p class="alert-error">{{ error() }}</p> }
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="form-label" for="email">Email</label>
          <input id="email" type="email" class="form-input" formControlName="email" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) { <p class="field-error">Enter a valid email.</p> }
        </div>
        <div>
          <label class="form-label" for="password">Password</label>
          <input id="password" type="password" class="form-input" formControlName="password" autocomplete="current-password" />
          @if (form.controls.password.touched && form.controls.password.invalid) { <p class="field-error">Enter your password.</p> }
        </div>
        <button class="btn-primary" [disabled]="loading()">{{ loading() ? "Logging in..." : "Login" }}</button>
      </form>
      <p class="mt-4 flex justify-between text-sm text-gray-600">
        <a class="auth-link" routerLink="/forgot-password">Forgot password?</a>
        <a class="auth-link" routerLink="/register">Register</a>
      </p>
    </section>
  `,
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  loading = signal(false);
  error = signal("");
  form = this.fb.nonNullable.group({
    email: ["", [Validators.required, Validators.email]],
    password: ["", Validators.required],
  });
  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true); this.error.set("");
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => void this.router.navigate(["/home"]),
      error: (err) => {
        this.loading.set(false);
        if (apiErrorCode(err) === "EMAIL_NOT_VERIFIED") {
          void this.router.navigate(["/otp"], { queryParams: { email, purpose: "verify-email" } });
        } else this.error.set(apiErrorMessage(err));
      },
    });
  }
}
