import { Component, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/auth/api-error";

@Component({
  selector: "app-register",
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h1 class="auth-title">Create account</h1>
      <p class="auth-subtitle">We will email you a 6-digit verification code.</p>
      @if (error()) { <p class="alert-error">{{ error() }}</p> }
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="form-label" for="name">Name</label>
          <input id="name" class="form-input" formControlName="name" autocomplete="name" />
          @if (form.controls.name.touched && form.controls.name.invalid) { <p class="field-error">Enter your name.</p> }
        </div>
        <div>
          <label class="form-label" for="email">Email</label>
          <input id="email" type="email" class="form-input" formControlName="email" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) { <p class="field-error">Enter a valid email.</p> }
        </div>
        <div>
          <label class="form-label" for="password">Password</label>
          <input id="password" type="password" class="form-input" formControlName="password" autocomplete="new-password" />
          @if (form.controls.password.touched && form.controls.password.invalid) { <p class="field-error">At least 8 characters.</p> }
        </div>
        <button class="btn-primary" [disabled]="loading()">{{ loading() ? "Creating..." : "Register" }}</button>
      </form>
      <p class="mt-4 text-sm text-gray-600">Already have an account? <a class="auth-link" routerLink="/login">Login</a></p>
    </section>
  `,
})
export class RegisterPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  loading = signal(false);
  error = signal("");
  form = this.fb.nonNullable.group({
    name: ["", [Validators.required, Validators.minLength(2)]],
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required, Validators.minLength(8)]],
  });
  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true); this.error.set("");
    const { name, email, password } = this.form.getRawValue();
    this.auth.register(name, email, password).subscribe({
      next: () => void this.router.navigate(["/otp"], { queryParams: { email, purpose: "verify-email" } }),
      error: (err) => { this.loading.set(false); this.error.set(apiErrorMessage(err)); },
    });
  }
}
