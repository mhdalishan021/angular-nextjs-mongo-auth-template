import { Component, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/auth/api-error";

@Component({
  selector: "app-reset-password",
  imports: [ReactiveFormsModule],
  template: `
    <section class="auth-card">
      <h1 class="auth-title">Set new password</h1>
      <p class="auth-subtitle">Choose a new password for your account.</p>
      @if (error()) { <p class="alert-error">{{ error() }}</p> }
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="form-label" for="password">New password</label>
          <input id="password" type="password" class="form-input" formControlName="password" autocomplete="new-password" />
          @if (form.controls.password.touched && form.controls.password.invalid) { <p class="field-error">At least 8 characters.</p> }
        </div>
        <div>
          <label class="form-label" for="confirm">Confirm password</label>
          <input id="confirm" type="password" class="form-input" formControlName="confirm" autocomplete="new-password" />
          @if (form.controls.confirm.touched && form.getRawValue().password !== form.getRawValue().confirm) {
            <p class="field-error">Passwords do not match.</p>
          }
        </div>
        <button class="btn-primary" [disabled]="loading()">{{ loading() ? "Updating..." : "Update password" }}</button>
      </form>
    </section>
  `,
})
export class ResetPasswordPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  loading = signal(false);
  error = signal("");
  form = this.fb.nonNullable.group({
    password: ["", [Validators.required, Validators.minLength(8)]],
    confirm: ["", Validators.required],
  });
  submit() {
    const { password, confirm } = this.form.getRawValue();
    if (this.form.invalid || password !== confirm) { this.form.markAllAsTouched(); return; }
    this.loading.set(true); this.error.set("");
    this.auth.resetPassword(password).subscribe({
      next: () => void this.router.navigate(["/login"]),
      error: (err) => { this.loading.set(false); this.error.set(apiErrorMessage(err)); },
    });
  }
}
