import { Routes } from "@angular/router";
import { authGuard } from "./core/auth/auth.guard";
import { HomePage } from "./pages/home/home";
import { LoginPage } from "./pages/login/login";
import { RegisterPage } from "./pages/register/register";
import { ForgotPasswordPage } from "./pages/forgot-password/forgot-password";
import { OtpPage } from "./pages/otp/otp";
import { ResetPasswordPage } from "./pages/reset-password/reset-password";

export const routes: Routes = [
  { path: "", redirectTo: "home", pathMatch: "full" },
  { path: "home", component: HomePage, canActivate: [authGuard] },
  { path: "login", component: LoginPage },
  { path: "register", component: RegisterPage },
  { path: "forgot-password", component: ForgotPasswordPage },
  { path: "otp", component: OtpPage },
  { path: "reset-password", component: ResetPasswordPage },
  { path: "**", redirectTo: "home" },
];
