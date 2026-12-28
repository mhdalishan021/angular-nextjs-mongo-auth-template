import { Component, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/auth/api-error";
import type { OtpPurpose } from "../../core/auth/auth.models";

@Component({
  selector: "app-otp",
  imports: [ReactiveFormsModule],
  template: `
    <section class="auth-card">
      <h1 class="auth-title">Enter code</h1>
      <p class="auth-subtitle">We sent a 6-digit code to {{ email }}. It expires in 10 minutes.</p>
      @if (error()) { <p class="alert-error">{{ error() }}</p> }
      @if (notice()) { <p class="alert-success">{{ notice() }}</p> }
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="form-label" for="code">6-digit code</label>
          <input id="code" class="form-input text-center tracking-widest" formControlName="code"
                 inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" />
          @if (form.controls.code.touched && form.controls.code.invalid) { <p class="field-error">Enter the 6-digit code.</p> }
        </div>
        <button class="btn-primary" [disabled]="loading()">{{ loading() ? "Verifying..." : "Verify" }}</button>
      </form>
      <button class="btn-secondary mt-4 w-full" [disabled]="resending()" (click)="resend()">
        {{ resending() ? "Sending..." : "Resend code" }}
      </button>
    </section>
  `,
})
export class OtpPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  email = this.route.snapshot.queryParamMap.get("email") ?? "";
  purpose: OtpPurpose = this.route.snapshot.queryParamMap.get("purpose") === "password-reset" ? "password-reset" : "verify-email";
  loading = signal(false);
  resending = signal(false);
  error = signal("");
  notice = signal("");
  form = this.fb.nonNullable.group({ code: ["", [Validators.required, Validators.pattern(/^\d{6}$/)]] });
  submit() {
    if (!this.email) { this.error.set("Missing email. Start again from login or register."); return; }
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true); this.error.set("");
    this.auth.verifyOtp(this.email, this.form.getRawValue().code, this.purpose).subscribe({
      next: () => void this.router.navigate([this.purpose === "verify-email" ? "/home" : "/reset-password"]),
      error: (err) => { this.loading.set(false); this.error.set(apiErrorMessage(err)); },
    });
  }
  resend() {
    if (!this.email) return;
    this.resending.set(true); this.error.set(""); this.notice.set("");
    this.auth.resendOtp(this.email, this.purpose).subscribe({
      next: (res) => { this.resending.set(false); this.notice.set(res.message); },
      error: (err) => { this.resending.set(false); this.error.set(apiErrorMessage(err)); },
    });
  }
}
