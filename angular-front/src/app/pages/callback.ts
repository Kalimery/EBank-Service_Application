import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../auth';

@Component({
  selector: 'app-callback',
  template: `
    @if (error()) { <div class="alert alert-danger">{{ error() }} <a href="/login">Try again</a></div> }
    @else { <p class="text-center text-muted">Signing in...</p> }`
})
export class Callback {
  private auth = inject(Auth);
  private router = inject(Router);
  error = signal('');

  constructor() {
    const q = inject(ActivatedRoute).snapshot.queryParamMap;
    const code = q.get('code');
    const state = q.get('state');
    if (!code || !state) { this.error.set('Login was cancelled or failed.'); return; }
    this.auth.handleCallback(code, state)
      .then(() => this.router.navigate([this.auth.hasRole('ADVISOR') ? '/advisor' : '/credits']))
      .catch(() => this.error.set('Login failed.'));
  }
}
