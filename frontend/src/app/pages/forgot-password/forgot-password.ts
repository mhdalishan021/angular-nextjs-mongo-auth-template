import { Component, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/auth/api-error";

@Component({
  selector: "app-forgot-password",
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h1 class="auth-title">Forgot password</h1>
      <p class="auth-subtitle">Enter your email and we will send a 6-digit reset code.</p>
      @if (error()) { <p class="alert-error">{{ error() }}</p> }
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="form-label" for="email">Email</label>
          <input id="email" type="email" class="form-input" formControlName="email" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) { <p class="field-error">Enter a valid email.</p> }
        </div>
        <button class="btn-primary" [disabled]="loading()">{{ loading() ? "Sending..." : "Send reset code" }}</button>
      </form>
      <p class="mt-4 text-sm text-gray-600"><a class="auth-link" routerLink="/login">Back to login</a></p>
    </section>
  `,
})
export class ForgotPasswordPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  loading = signal(false);
  error = signal("");
  form = this.fb.nonNullable.group({ email: ["", [Validators.required, Validators.email]] });
  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true); this.error.set("");
    const { email } = this.form.getRawValue();
    this.auth.forgotPassword(email).subscribe({
      next: () => void this.router.navigate(["/otp"], { queryParams: { email, purpose: "password-reset" } }),
      error: (err) => { this.loading.set(false); this.error.set(apiErrorMessage(err)); },
    });
  }
}
