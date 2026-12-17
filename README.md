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
