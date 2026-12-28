import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { Router } from "@angular/router";
import { catchError, switchMap, throwError } from "rxjs";
import { AuthService } from "./auth.service";
import { environment } from "../../../environments/environment";

// Endpoints where a 401 is expected and must NOT trigger a refresh loop.
const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/otp/", "/auth/forgot-password", "/auth/reset-password"];

/**
 * Sends cookies with API calls; on a 401 tries ONE refresh-and-retry,
 * then redirects to /login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const isApi = req.url.startsWith(environment.apiUrl);
  const request = isApi ? req.clone({ withCredentials: true }) : req;

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      const skip = !isApi || NO_REFRESH.some((path) => req.url.includes(path));
      if (err.status !== 401 || skip) return throwError(() => err);
      return auth.refresh().pipe(
        switchMap(() => next(request)),
        catchError((refreshErr) => {
          auth.currentUser.set(null);
          void router.navigate(["/login"]);
          return throwError(() => refreshErr);
        }),
      );
    }),
  );
};
