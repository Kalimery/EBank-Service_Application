export const API = 'http://localhost:9999';
const OIDC = 'http://localhost:8180/realms/ebank/protocol/openid-connect';
export const KEYCLOAK_AUTH = `${OIDC}/auth`;
export const KEYCLOAK_TOKEN = `${OIDC}/token`;
export const KEYCLOAK_LOGOUT = `${OIDC}/logout`;
export const CLIENT_ID = 'ebank-angular';
export const REDIRECT_URI = 'http://localhost:4200/callback';
// telegram-bot-service (AI agent), not behind the gateway
export const AGENT = 'http://localhost:8070';
