import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CLIENT_ID, KEYCLOAK_AUTH, KEYCLOAK_LOGOUT, KEYCLOAK_TOKEN, REDIRECT_URI } from './config';

interface TokenResponse { access_token: string; }

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly token = signal<string | null>(this.read());
  readonly claims = computed(() => this.decode(this.token()));
  readonly loggedIn = computed(() => {
    const c = this.claims();
    return !!c && c.exp * 1000 > Date.now();
  });
  readonly username = computed(() => this.claims()?.preferred_username ?? '');
  readonly roles = computed<string[]>(() => this.claims()?.realm_access?.roles ?? []);

  constructor(private http: HttpClient) {}

  get accessToken(): string | null { return this.loggedIn() ? this.token() : null; }
  hasRole(role: string): boolean { return this.roles().includes(role); }

  // OpenID Connect authorization code flow with PKCE: the password never goes through Angular
  async login(): Promise<void> {
    const verifier = this.random(48);
    const state = this.random(16);
    try {
      sessionStorage.setItem('pkce_verifier', verifier);
      sessionStorage.setItem('pkce_state', state);
    } catch { /* storage unavailable */ }
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const params = new URLSearchParams({
      client_id: CLIENT_ID, response_type: 'code', scope: 'openid',
      redirect_uri: REDIRECT_URI, state,
      code_challenge: this.base64Url(new Uint8Array(digest)), code_challenge_method: 'S256'
    });
    window.location.href = `${KEYCLOAK_AUTH}?${params}`;
  }

  async handleCallback(code: string, state: string): Promise<void> {
    const verifier = sessionStorage.getItem('pkce_verifier');
    if (!verifier || state !== sessionStorage.getItem('pkce_state')) throw new Error('Invalid state');
    const body = new URLSearchParams({
      grant_type: 'authorization_code', client_id: CLIENT_ID, code,
      redirect_uri: REDIRECT_URI, code_verifier: verifier
    });
    const res = await firstValueFrom(this.http.post<TokenResponse>(KEYCLOAK_TOKEN, body.toString(),
      { headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }) }));
    sessionStorage.removeItem('pkce_verifier');
    sessionStorage.removeItem('pkce_state');
    this.token.set(res.access_token);
    try { sessionStorage.setItem('token', res.access_token); } catch { /* storage unavailable */ }
  }

  // Ends the Keycloak session too, so the next login can use another account
  logout(): void {
    this.token.set(null);
    try { sessionStorage.removeItem('token'); } catch { /* storage unavailable */ }
    const params = new URLSearchParams({ client_id: CLIENT_ID, post_logout_redirect_uri: 'http://localhost:4200/login' });
    window.location.href = `${KEYCLOAK_LOGOUT}?${params}`;
  }

  private random(bytes: number): string {
    return this.base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
  }

  private base64Url(data: Uint8Array): string {
    let s = '';
    data.forEach(b => s += String.fromCharCode(b));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  private read(): string | null {
    try { return sessionStorage.getItem('token'); } catch { return null; }
  }

  private decode(token: string | null): any {
    if (!token) return null;
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload));
    } catch { return null; }
  }
}
