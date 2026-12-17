import { Component, inject } from '@angular/core';
import { Auth } from '../auth';

@Component({
  selector: 'app-login',
  template: `
    <div class="mx-auto text-center" style="max-width: 360px">
      <h4 class="mb-3">E-Bank</h4>
      <button class="btn btn-primary w-100" (click)="auth.login()">Sign in with Keycloak</button>
      <p class="text-muted small mt-3">Demo users: client1, client2, advisor (password 1234).</p>
    </div>`
})
export class Login {
  auth = inject(Auth);
}
