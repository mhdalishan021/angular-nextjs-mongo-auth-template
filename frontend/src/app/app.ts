import { Component, inject } from "@angular/core";
import { Router, RouterLink, RouterOutlet } from "@angular/router";
import { AuthService } from "./core/auth/auth.service";
import { environment } from "../environments/environment";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, RouterLink],
  template: `
    <header class="border-b border-gray-200 bg-white">
      <nav class="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <a routerLink="/home" class="font-semibold">{{ appName }}</a>
        <div class="flex items-center gap-4 text-sm">
          @if (auth.currentUser(); as user) {
            <span class="text-gray-600">{{ user.name }}</span>
            <button class="btn-secondary" (click)="logout()">Logout</button>
          } @else {
            <a class="auth-link" routerLink="/login">Login</a>
            <a class="auth-link" routerLink="/register">Register</a>
          }
        </div>
      </nav>
    </header>
    <main class="mx-auto max-w-5xl px-4 pb-10"><router-outlet /></main>
  `,
})
export class App {
  protected auth = inject(AuthService);
  private router = inject(Router);
  protected appName = environment.appName;
  constructor() { this.auth.ensureSession().subscribe(); }
  logout() { this.auth.logout().subscribe(() => void this.router.navigate(["/login"])); }
}
