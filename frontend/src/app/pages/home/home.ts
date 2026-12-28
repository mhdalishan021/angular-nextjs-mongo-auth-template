import { Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";

/** Protected placeholder — replace with your app's real dashboard. */
@Component({
  selector: "app-home",
  template: `
    <section class="auth-card max-w-2xl">
      <h1 class="auth-title">Home</h1>
      <p class="auth-subtitle">You are logged in. Build your app here.</p>
      @if (auth.currentUser(); as user) {
        <dl class="space-y-2 text-sm">
          <div class="flex gap-2"><dt class="w-28 font-medium text-gray-500">Name</dt><dd>{{ user.name }}</dd></div>
          <div class="flex gap-2"><dt class="w-28 font-medium text-gray-500">Email</dt><dd>{{ user.email }}</dd></div>
          <div class="flex gap-2"><dt class="w-28 font-medium text-gray-500">Role</dt><dd>{{ user.role }}</dd></div>
          <div class="flex gap-2"><dt class="w-28 font-medium text-gray-500">Verified</dt><dd>{{ user.isEmailVerified ? "Yes" : "No" }}</dd></div>
          <div class="flex gap-2"><dt class="w-28 font-medium text-gray-500">User ID</dt><dd class="break-all">{{ user.id }}</dd></div>
        </dl>
      }
      <button class="btn-secondary mt-6" (click)="logout()">Logout</button>
    </section>
  `,
})
export class HomePage {
  protected auth = inject(AuthService);
  private router = inject(Router);
  logout() { this.auth.logout().subscribe(() => void this.router.navigate(["/login"])); }
}
