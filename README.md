# E-Bank, Part 1

Requirements: JDK 21. Run each command in its own terminal, in this order,
waiting for each service to start (Windows: use `mvnw.cmd`).

    ./mvnw -pl config-service spring-boot:run
    ./mvnw -pl discovery-service spring-boot:run
    ./mvnw -pl customer-service spring-boot:run
    ./mvnw -pl ebank-service spring-boot:run
    ./mvnw -pl gateway-service spring-boot:run

## Tests
- Eureka: http://localhost:8761
- Customers: http://localhost:9999/CUSTOMER-SERVICE/customers
- Accounts: http://localhost:9999/EBANK-SERVICE/accounts
- Swagger: http://localhost:8056/swagger-ui.html and http://localhost:8057/swagger-ui.html
- Circuit breaker: stop customer-service, reload accounts: the customer shows "Not available".

## Credit and notifications

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env

Demo users (password 1234, local demo only): client1, client2, advisor.

Get a token (POST, x-www-form-urlencoded) from
http://localhost:8180/realms/ebank/protocol/openid-connect/token
with grant_type=password, client_id=ebank-angular, username, password.

Send it as a Bearer token to http://localhost:9999/CREDIT-SERVICE:
- POST /credits {"amount":50000,"months":24} (client)
- GET /credits/mine (client), GET /credits (advisor)
- PUT /credits/{reference}/decision {"accepted":true,"reason":"Stable income"} (advisor)
- GET /credits/stats?from=2026-12-01&to=2026-12-31 (advisor)

Notifications (client): http://localhost:9999/NOTIFICATION-SERVICE/notifications

## Telegram bot (MCP)
1. Recreate Keycloak so the new realm settings load: `docker compose up -d --force-recreate keycloak`.
   Demo user IDs change, so also delete the `data` folders before restarting.
2. Set TELEGRAM_BOT_TOKEN (IntelliJ: Run configuration, Environment variables).
3. Start telegram-bot-service after credit-service.
4. As client1: POST http://localhost:9999/CREDIT-SERVICE/credits/telegram-code with the Bearer token.
5. In Telegram: /link CODE, then /credit, amount, months, YES. Use /status to follow it.

## AI agent (Telegram, Discord, REST)
Environment variables of TelegramBotApplication:
OPENAI_API_KEY, TELEGRAM_BOT_TOKEN, AI_ALLOWED_CHAT_IDS (send /id to the bot to get yours),
and optionally DISCORD_BOT_TOKEN (enable Message Content Intent) and DISCORD_ALLOWED_USER_IDS.

Start customer-service and ebank-service before the bot.
REST test: http://localhost:8070/chat?question=List%20the%20customers

## Angular front end
Requirements: Node 22 and the Angular CLI (installed by `npm install`).

    cd angular-front
    npm install
    npm start        # http://localhost:4200

Start everything else first (Keycloak, config, discovery, customer, ebank, gateway, credit, notification;
telegram-bot-service for the Assistant page). Log in with client1 / client2 / advisor (password 1234).
- client: request a credit, see own requests and notifications, get a Telegram link code
- advisor: see all requests, accept or reject with a reason, statistics by date range
- everyone: accounts list (customer shown as "Not available" if customer-service is down) and the AI assistant

The gateway allows CORS for http://localhost:4200 (config-service, gateway-service.properties).

## Architecture
![Architecture](docs/architecture.png)

Source: `docs/architecture.mmd` (Mermaid). Two deposit paths reach the same `credit-service`:
Angular (OIDC login with Keycloak, Bearer token through the gateway) and Telegram (bot, MCP tool call
authenticated as the `ebank-bot` service account). Both go through the same `submit` validation and are
attached to the verified client id (`sub` claim). Kafka carries `CREATED`, `ACCEPTED` and `REJECTED` events.

## Security
- Angular signs in with the OpenID Connect authorization code flow with PKCE (client `ebank-angular`, no password handled by Angular).
- APIs are OAuth 2.0 resource servers (Spring Security). Roles come from the Keycloak realm roles.
- CLIENT: create a request, read only its own requests (`GET /credits/{reference}` returns 403 for another client), notifications.
- ADVISOR: list all requests, decide, statistics.
- BOT (service account): only the `/mcp` endpoint of credit-service.

## Kafka
- Broker: `apache/kafka:4.1.1` from `docker-compose.yml`, `localhost:9092`, single node.
- Topic `credit-events` (auto-created). Message key = credit reference, value = JSON `{eventId, type, reference, clientId}`.
- credit-service publishes after the database save. notification-service consumes with group `notifications`,
  `auto-offset-reset=earliest` and stores one notification per `eventId` (the id is the primary key), so a replayed event creates no duplicate.

## Demo accounts (local only, password `1234`)
| User | Role |
|---|---|
| client1, client2 | CLIENT |
| advisor | ADVISOR |

## Scenarios to test
1. As client1 in Angular: My credits, enter amount and months, Review, Confirm. The reference is shown and the request appears in the list.
2. As client1: get a link code in Angular, send `/link CODE` to the bot, then `/credit`, amount, months, `YES`. The reference comes back; the request appears in Angular too.
3. As advisor: Credit requests shows both requests. Accept or reject the Telegram one with a reason. The counters and average decision time update (use the date filter).
4. As client1: the status changes and a notification appears. `/status` in Telegram shows it as well (extension: request tracking through Telegram).
5. Forbidden calls: client2 requesting `GET /credits/{reference}` of client1 gets 403; a client calling `/credits/stats` or `PUT /credits/{reference}/decision` gets 403.
6. Interrupted deposit: send `/credit`, an amount, then `/cancel` (or stop). Nothing is saved: `GET /credits/mine` is unchanged.
7. Notifications: stop notification-service, decide a request, restart it. The notification appears. Re-send the same event to `credit-events` with the same `eventId`: still one notification.

## Screenshots
Add the captures of the scenarios above in `docs/screenshots/` and link them here.

## Extension chosen
Request tracking through Telegram: MCP tool `myCreditRequests` (also exposed as `/status`) returns the status of the linked client's own requests only.
