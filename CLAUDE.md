# CLAUDE.md

Contexto permanente del proyecto. Estas reglas aplican a **todo** el código generado en este repositorio.

---

## 1. Qué es este proyecto

Prueba técnica de microservicios. Dos servicios que se comunican por REST:

| Servicio | Stack | Responsabilidad |
|---|---|---|
| `order-service` | Node.js + NestJS + TypeScript + PostgreSQL | Crear y consultar órdenes, solicitar el pago, actualizar el estado |
| `payment-service` | Java 17 + Quarkus + PostgreSQL | Procesar y registrar pagos, retornar `APPROVED` o `REJECTED` |

Ambos implementan **arquitectura hexagonal** (puertos y adaptadores).

La evaluación pondera así:

| Criterio | Peso |
|---|---|
| Arquitectura hexagonal | 25% |
| Calidad y organización del código | 20% |
| Funcionamiento de los dos servicios | 20% |
| Comunicación NestJS ↔ Quarkus | 15% |
| Persistencia | 10% |
| Pruebas | 5% |
| Documentación | 5% |

**Se valora más una implementación simple, clara y bien estructurada que agregar funcionalidad extra.**

---

## 2. Reglas duras (no negociables)

### 2.1 Código

- **Cero comentarios en el código.** Ni `//`, ni `/* */`, ni `#`, ni JSDoc, ni Javadoc, ni TODO, ni comentarios de sección tipo `// ---- Domain ----`. El código se explica por sus nombres. Única excepción permitida: los archivos de configuración que lo requieran por formato (no aplica a `.ts` ni `.java`).
- **Cero emojis** en código, README, commits, logs o cualquier archivo del repositorio.
- **Sin `console.log`, `System.out.println`, prints de depuración ni código muerto.**
- **Sin código comentado** "por si acaso".
- Identificadores, nombres de archivo, clases, métodos y variables **en inglés**. La documentación (`README.md`) **en español**.
- Sin librerías fuera de las listadas en la sección 5. Nada de Lombok, MapStruct, AutoMapper ni utilidades que oculten el mapeo.

### 2.2 Alcance

Está **explícitamente fuera de alcance** y no debe implementarse:

Circuit Breaker, Retry, Kafka, SAGA, Outbox Pattern, Redis, autenticación, autorización, API Gateway, Kubernetes, caché, rate limiting, health checks personalizados, métricas, tracing distribuido, migraciones con Flyway/Liquibase, paginación, listado general de órdenes, borrado, actualización manual de órdenes, soft delete, auditoría, eventos de dominio, CQRS, Value Objects (`Money`, `CustomerName`, etc.), envelopes de respuesta.

Si algo no está pedido en el enunciado, **no se implementa**. Agregar cosas resta puntos.

### 2.3 Arquitectura hexagonal

Estas son las reglas que se verifican archivo por archivo:

1. **`domain/` no importa NADA de framework ni de librerías externas.**
   - En TypeScript: sin `@nestjs/*`, sin `typeorm`, sin `class-validator`, sin `axios`. Solo TypeScript puro.
   - En Java: sin `jakarta.*`, sin `io.quarkus.*`, sin `com.fasterxml.*`, sin `org.hibernate.*`. Solo JDK.
   - Excepción única y obligatoria: `java.util.UUID`, `java.math.BigDecimal`, `java.time.Instant` son JDK, están permitidos.

2. **`application/` no importa NADA de framework.**
   - Los casos de uso son clases planas. Sin `@Injectable`, sin `@ApplicationScoped`, sin `@Transactional`, sin `@Inject`. Reciben sus dependencias por constructor, tipadas contra **puertos**.
   - El cableado se resuelve en `infrastructure/config/`.

3. **`application/` solo depende de `domain/`.** Nunca de `infrastructure/`.

4. **`infrastructure/` depende de `domain/` y `application/`.** Es la única capa que conoce NestJS, TypeORM, Quarkus, JPA, HTTP.

5. **Doble modelo obligatorio.** El modelo de dominio y la entidad de persistencia son clases **distintas**, unidas por un mapper explícito en `infrastructure/persistence/mapper/`.
   - `Order` (dominio, POJO puro) ≠ `OrderOrmEntity` (TypeORM, con decoradores).
   - `Payment` (dominio, POJO puro) ≠ `PaymentEntity` (JPA, con anotaciones).
   - Nunca anotar el modelo de dominio con decoradores de ORM. Nunca reutilizar la entidad de persistencia como modelo de dominio.

6. **Los DTOs no cruzan capas.** Los DTOs REST viven en `infrastructure/rest/dto/` y los DTOs del cliente HTTP en `infrastructure/client/dto/`. Ninguno entra a `application/` ni a `domain/`. La conversión ocurre en mappers de infraestructura.

7. **Los controllers/resources dependen de puertos de entrada** (`domain/port/in/`), nunca de la clase concreta del caso de uso.

8. **La lógica de negocio vive en el dominio.** Los controllers y resources solo traducen. Los repositorios solo persisten. Las transiciones de estado son métodos del modelo de dominio.

9. **Los puertos de salida devuelven tipos de dominio.** `PaymentGatewayPort.requestPayment()` devuelve `PaymentResult` (dominio), no el DTO de la respuesta HTTP de Quarkus.

### 2.4 Errores

- El dominio y la aplicación lanzan **errores de dominio** (`OrderNotFoundError`, `InvalidOrderError`, `PaymentNotFoundException`, `InvalidPaymentException`, `PaymentGatewayUnavailableError`).
- **Nunca** lanzar `NotFoundException` de NestJS ni `WebApplicationException` de JAX-RS desde `domain/` o `application/`.
- La traducción a HTTP ocurre en el borde: `ExceptionFilter` (Nest) y `ExceptionMapper` (Quarkus).
- Formato de error **idéntico en ambos servicios**:

```json
{
  "code": "ORDER_NOT_FOUND",
  "message": "Order c2cab55c-65b4-433a-b51a-53d12566d021 was not found",
  "timestamp": "2026-08-19T14:32:10.123Z"
}
```

- Mapeo de códigos:

| Código | HTTP |
|---|---|
| `INVALID_ORDER` / `INVALID_PAYMENT` / validación de DTO | 400 |
| `ORDER_NOT_FOUND` / `PAYMENT_NOT_FOUND` | 404 |
| `INTERNAL_ERROR` (cualquier excepción no controlada) | 500 |

- El handler de 500 **nunca** filtra stack traces ni mensajes internos al cliente.

### 2.5 Dinero

- PostgreSQL: `numeric(15,2)`.
- Java: `BigDecimal`. Nunca `double` ni `float`.
- TypeScript: `number`, con `transformer` explícito en la columna de TypeORM para convertir el `string` que devuelve el driver de `numeric`.

---

## 3. Estructura de carpetas exacta

```
technical-test/
├── order-service/
├── payment-service/
├── docker-compose.yml
├── init-db/
│   └── 01-create-databases.sql
├── CLAUDE.md
└── README.md
```

### 3.1 order-service (NestJS)

```
order-service/
├── src/
│   ├── domain/
│   │   ├── model/
│   │   │   ├── order.ts
│   │   │   ├── order-status.ts
│   │   │   └── payment-result.ts
│   │   ├── error/
│   │   │   ├── domain.error.ts
│   │   │   ├── order-not-found.error.ts
│   │   │   ├── invalid-order.error.ts
│   │   │   └── payment-gateway-unavailable.error.ts
│   │   └── port/
│   │       ├── in/
│   │       │   ├── create-order.use-case.ts
│   │       │   └── get-order.use-case.ts
│   │       └── out/
│   │           ├── order-repository.port.ts
│   │           └── payment-gateway.port.ts
│   ├── application/
│   │   └── usecase/
│   │       ├── create-order.service.ts
│   │       └── get-order.service.ts
│   ├── infrastructure/
│   │   ├── rest/
│   │   │   ├── order.controller.ts
│   │   │   ├── dto/
│   │   │   │   ├── create-order-request.dto.ts
│   │   │   │   ├── order-response.dto.ts
│   │   │   │   └── error-response.dto.ts
│   │   │   ├── mapper/
│   │   │   │   └── order-rest.mapper.ts
│   │   │   └── exception/
│   │   │       └── domain-exception.filter.ts
│   │   ├── persistence/
│   │   │   ├── typeorm-order.repository.ts
│   │   │   ├── entity/
│   │   │   │   └── order.orm-entity.ts
│   │   │   └── mapper/
│   │   │       └── order-persistence.mapper.ts
│   │   ├── client/
│   │   │   ├── http-payment.gateway.ts
│   │   │   └── dto/
│   │   │       ├── payment-request.dto.ts
│   │   │       └── payment-response.dto.ts
│   │   └── config/
│   │       ├── tokens.ts
│   │       ├── database.config.ts
│   │       ├── persistence.module.ts
│   │       ├── payment-client.module.ts
│   │       └── order.module.ts
│   ├── app.module.ts
│   └── main.ts
├── test/
│   ├── create-order.service.spec.ts
│   ├── get-order.service.spec.ts
│   └── double/
│       ├── in-memory-order.repository.ts
│       └── fake-payment.gateway.ts
├── .env.example
├── Dockerfile
├── package.json
├── tsconfig.json
├── nest-cli.json
└── README.md
```

### 3.2 payment-service (Quarkus)

Paquete base: `com.technicaltest.payment`

```
payment-service/
├── src/
│   ├── main/
│   │   ├── java/com/technicaltest/payment/
│   │   │   ├── domain/
│   │   │   │   ├── model/
│   │   │   │   │   ├── Payment.java
│   │   │   │   │   └── PaymentStatus.java
│   │   │   │   ├── policy/
│   │   │   │   │   └── PaymentApprovalPolicy.java
│   │   │   │   ├── exception/
│   │   │   │   │   ├── DomainException.java
│   │   │   │   │   ├── PaymentNotFoundException.java
│   │   │   │   │   └── InvalidPaymentException.java
│   │   │   │   └── port/
│   │   │   │       ├── in/
│   │   │   │       │   ├── ProcessPaymentUseCase.java
│   │   │   │       │   ├── ProcessPaymentCommand.java
│   │   │   │       │   └── GetPaymentUseCase.java
│   │   │   │       └── out/
│   │   │   │           └── PaymentRepositoryPort.java
│   │   │   ├── application/
│   │   │   │   └── usecase/
│   │   │   │       ├── ProcessPaymentService.java
│   │   │   │       └── GetPaymentService.java
│   │   │   └── infrastructure/
│   │   │       ├── rest/
│   │   │       │   ├── PaymentResource.java
│   │   │       │   ├── dto/
│   │   │       │   │   ├── ProcessPaymentRequest.java
│   │   │       │   │   ├── PaymentResponse.java
│   │   │       │   │   └── ErrorResponse.java
│   │   │       │   ├── mapper/
│   │   │       │   │   └── PaymentRestMapper.java
│   │   │       │   └── exception/
│   │   │       │       ├── DomainExceptionMapper.java
│   │   │       │       ├── ValidationExceptionMapper.java
│   │   │       │       └── UnexpectedExceptionMapper.java
│   │   │       ├── persistence/
│   │   │       │   ├── PaymentRepositoryAdapter.java
│   │   │       │   ├── PaymentPanacheRepository.java
│   │   │       │   ├── entity/
│   │   │       │   │   └── PaymentEntity.java
│   │   │       │   └── mapper/
│   │   │       │       └── PaymentPersistenceMapper.java
│   │   │       └── config/
│   │   │           └── UseCaseProducer.java
│   │   └── resources/
│   │       └── application.properties
│   └── test/java/com/technicaltest/payment/
│       ├── application/usecase/
│       │   ├── ProcessPaymentServiceTest.java
│       │   └── GetPaymentServiceTest.java
│       └── testdouble/
│           └── InMemoryPaymentRepository.java
├── Dockerfile
├── pom.xml
└── README.md
```

`payment-service` **no** tiene carpeta `client/` porque no consume a nadie. Es correcto.

---

## 4. Contratos y comportamiento

### 4.1 Modelo de dominio `Order`

- Campos: `id` (UUID string), `customerName`, `description`, `amount`, `status`, `createdAt`.
- Estados: `PENDING`, `PAID`, `PAYMENT_FAILED`.
- Constructor **privado**. Dos formas de instanciar:
  - `Order.create(customerName, description, amount)`: valida invariantes, genera `id` y `createdAt`, nace en `PENDING`.
  - `Order.restore(id, customerName, description, amount, status, createdAt)`: rehidratación desde persistencia, sin validar.
- Invariantes en `create`: `customerName` no vacío, `description` no vacía, `amount > 0`. Si falla, lanza `InvalidOrderError`.
- Transiciones: `markAsPaid()` y `markAsPaymentFailed()`. Solo válidas desde `PENDING`; en otro caso lanzan `InvalidOrderError`. El caso de uso **nunca** asigna `status` directamente.

### 4.2 Modelo de dominio `Payment`

- Campos: `id` (UUID), `orderId` (UUID), `amount` (BigDecimal), `status`, `createdAt` (Instant).
- Estados: `APPROVED`, `REJECTED`.
- Regla de negocio en `PaymentApprovalPolicy`: `amount <= 1000000` → `APPROVED`; `amount > 1000000` → `REJECTED`. El umbral es una constante del dominio.
- `Payment.evaluate(orderId, amount, policy)` valida invariantes, aplica la política y devuelve el `Payment` ya con su status. `Payment.restore(...)` para rehidratar.
- Invariantes: `orderId` no nulo, `amount > 0`. Si falla, lanza `InvalidPaymentException`.

### 4.3 Puertos

```typescript
export interface CreateOrderCommand {
  customerName: string;
  description: string;
  amount: number;
}

export interface CreateOrderUseCase {
  execute(command: CreateOrderCommand): Promise<Order>;
}

export interface GetOrderUseCase {
  execute(id: string): Promise<Order>;
}

export interface OrderRepositoryPort {
  save(order: Order): Promise<Order>;
  findById(id: string): Promise<Order | null>;
}

export interface PaymentGatewayPort {
  requestPayment(orderId: string, amount: number): Promise<PaymentResult>;
}
```

`PaymentResult` es un tipo de dominio con `status: 'APPROVED' | 'REJECTED'`.

```java
public interface ProcessPaymentUseCase {
    Payment execute(ProcessPaymentCommand command);
}

public interface GetPaymentUseCase {
    Payment execute(UUID id);
}

public interface PaymentRepositoryPort {
    Payment save(Payment payment);
    Optional<Payment> findById(UUID id);
}
```

### 4.4 Flujo de `POST /orders`

1. El controller valida el DTO con `class-validator` y lo mapea a `CreateOrderCommand`.
2. `CreateOrderService` construye la orden con `Order.create(...)` y la persiste en `PENDING`.
3. Llama a `PaymentGatewayPort.requestPayment(order.id, order.amount)`.
4. Si `APPROVED` → `order.markAsPaid()`. Si `REJECTED` → `order.markAsPaymentFailed()`. Persiste y devuelve.
5. Si el gateway lanza `PaymentGatewayUnavailableError`, **la orden queda en `PENDING`**, ya persistida, y se responde `201` con `status: PENDING`. La aplicación no se cae. Esta decisión se documenta en el README.

### 4.5 Decisiones documentadas en el README

- **Payment Service caído → la orden queda en `PENDING`.** Marcarla `PAYMENT_FAILED` colapsaría dos situaciones distintas: un rechazo real del pago y una indisponibilidad técnica. Los estados permitidos no incluyen un estado para "no evaluado", así que `PENDING` es la lectura honesta.
- **Payment Service no valida la existencia de la orden.** Está prohibido consultar tablas del otro servicio y el enunciado no define un callback. Solo valida `orderId` obligatorio y `amount > 0`.
- **`orders` no guarda `paymentId`.** El enunciado pide campos mínimos; agregarlo introduce acoplamiento no solicitado.
- **Una instancia de PostgreSQL con dos bases separadas** (`orders_db`, `payments_db`). El enunciado lo acepta explícitamente y simplifica la ejecución local.

---

## 5. Dependencias permitidas

### order-service

`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/config`, `@nestjs/typeorm`, `@nestjs/axios`, `@nestjs/swagger`, `typeorm`, `pg`, `class-validator`, `class-transformer`, `axios`, `rxjs`, `reflect-metadata`, `uuid`.

Dev: `@nestjs/cli`, `@nestjs/testing`, `typescript`, `jest`, `ts-jest`, `@types/*`.

### payment-service

`quarkus-rest`, `quarkus-rest-jackson`, `quarkus-hibernate-orm-panache`, `quarkus-jdbc-postgresql`, `quarkus-hibernate-validator`, `quarkus-smallrye-openapi`.

Test: `quarkus-junit5`. **Sin Mockito**, los dobles de prueba se escriben a mano.

---

## 6. Configuración

| Variable | Servicio | Valor por defecto |
|---|---|---|
| `PORT` | order | `3000` |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | order | `localhost` / `5432` / `postgres` / `postgres` / `orders_db` |
| `PAYMENT_SERVICE_URL` | order | `http://localhost:8080` |
| `PAYMENT_SERVICE_TIMEOUT_MS` | order | `5000` |
| `quarkus.http.port` | payment | `8080` |
| `quarkus.datasource.jdbc.url` | payment | `jdbc:postgresql://localhost:5432/payments_db` |

`quarkus.hibernate-orm.database.generation=update` y `synchronize: true` en TypeORM. No se usan migraciones (fuera de alcance).

---

## 7. Pruebas

- Ambos servicios: pruebas **unitarias puras sobre los casos de uso**, con dobles escritos a mano. Sin base de datos, sin `@QuarkusTest`, sin `Test`Containers, sin levantar el contexto del framework.
- `order-service`: `APPROVED` → la orden queda `PAID`; `REJECTED` → la orden queda `PAYMENT_FAILED`; gateway caído → la orden queda `PENDING`; `GET` de orden inexistente → `OrderNotFoundError`.
- `payment-service`: `800000` → `APPROVED`; `1500000` → `REJECTED`; `1000000` → `APPROVED` (límite exacto); `amount <= 0` → `InvalidPaymentException`.
- Que los tests corran sin base de datos es en sí mismo la demostración de que la arquitectura hexagonal está bien hecha.

---

## 8. Checklist de verificación por archivo

Antes de dar por terminada cualquier fase, verificar:

- [ ] Ningún archivo bajo `domain/` tiene imports de framework.
- [ ] Ningún archivo bajo `application/` tiene imports de framework ni anotaciones.
- [ ] Ningún archivo tiene comentarios ni emojis.
- [ ] El modelo de dominio y la entidad de persistencia son clases distintas.
- [ ] Los controllers dependen de interfaces de `port/in/`.
- [ ] Los errores de dominio se traducen a HTTP solo en los filters/mappers.
- [ ] No hay `console.log` ni `System.out.println`.
- [ ] No se implementó nada de la lista de fuera de alcance.
