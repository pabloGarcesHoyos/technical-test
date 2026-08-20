# Prueba técnica: microservicios de órdenes y pagos

Dos microservicios independientes que se comunican por REST, cada uno con su propia base de datos y ambos construidos con arquitectura hexagonal (puertos y adaptadores).

`order-service` recibe la creación de una orden, la persiste en estado `PENDING`, solicita el pago a `payment-service` y actualiza el estado de la orden según la respuesta. `payment-service` evalúa el monto contra su política de aprobación, registra el pago y devuelve `APPROVED` o `REJECTED`.

## Flujo

```
Cliente
   |
   |  POST /orders { customerName, description, amount }
   v
order-service (NestJS, puerto 3000)
   |
   |  1. Order.create(...) -> status PENDING
   |  2. guarda la orden en orders_db
   |
   |  3. POST /payments { orderId, amount }
   v
payment-service (Quarkus, puerto 8080)
   |
   |  4. PaymentApprovalPolicy: amount <= 1000000 ? APPROVED : REJECTED
   |  5. guarda el pago en payments_db
   |
   |  6. { paymentId, orderId, status }
   v
order-service
   |
   |  7. APPROVED -> order.markAsPaid()      -> status PAID
   |     REJECTED -> order.markAsPaymentFailed() -> status PAYMENT_FAILED
   |  8. guarda la orden actualizada
   |
   |  9. 201 { id, customerName, description, amount, status, createdAt }
   v
Cliente
```

Si `payment-service` no responde, la orden permanece en `PENDING` y `order-service` responde `201` de todas formas. La justificación está en "Decisiones de diseño".

## Stack

| Servicio | Lenguaje | Framework | Persistencia | Base de datos | Puerto |
|---|---|---|---|---|---|
| `order-service` | TypeScript (Node.js 20) | NestJS 11 | TypeORM | `orders_db` | 3000 |
| `payment-service` | Java 17 | Quarkus 3.38 | Hibernate ORM con Panache | `payments_db` | 8080 |

Ambas bases viven en una única instancia de PostgreSQL 16.

## Requisitos previos

Para la ejecución con Docker:

- Docker 24 o superior
- Docker Compose v2

Para la ejecución local sin Docker:

- Node.js 20 o superior y npm 10
- JDK 17
- PostgreSQL 16 accesible en `localhost:5432`

## Ejecución con Docker Compose

Desde la raíz del repositorio:

```bash
docker compose up --build
```

Esto levanta tres contenedores: PostgreSQL (con las bases `orders_db` y `payments_db` creadas por el script de `init-db/`), `payment-service` y `order-service`. El arranque de los servicios espera a que el healthcheck de PostgreSQL esté en verde.

Para detener y conservar los datos:

```bash
docker compose down
```

Para detener y borrar el volumen de datos:

```bash
docker compose down -v
```

## Ejecución local sin Docker

1. Levantar PostgreSQL y crear las dos bases:

```bash
psql -U postgres -c "CREATE DATABASE orders_db;"
psql -U postgres -c "CREATE DATABASE payments_db;"
```

2. Arrancar `payment-service` (puerto 8080):

```bash
cd payment-service
./mvnw quarkus:dev
```

3. En otra terminal, arrancar `order-service` (puerto 3000):

```bash
cd order-service
cp .env.example .env
npm install
npm run start:dev
```

Ambos servicios crean sus tablas automáticamente al arrancar (`synchronize` en TypeORM y `schema-management.strategy=update` en Hibernate). No se usan migraciones.

## Endpoints

### order-service (http://localhost:3000)

| Método | Ruta | Descripción | Códigos |
|---|---|---|---|
| POST | `/orders` | Crea la orden y solicita su pago | 201, 400, 500 |
| GET | `/orders/{id}` | Consulta una orden por su id | 200, 400, 404, 500 |
| GET | `/api` | Documentación Swagger UI | 200 |

### payment-service (http://localhost:8080)

| Método | Ruta | Descripción | Códigos |
|---|---|---|---|
| POST | `/payments` | Procesa y registra un pago | 201, 400, 500 |
| GET | `/payments/{id}` | Consulta un pago por su id | 200, 404, 500 |
| GET | `/swagger-ui` | Documentación Swagger UI | 200 |
| GET | `/openapi` | Especificación OpenAPI | 200 |

## Ejemplos

### Crear una orden aprobada (monto 800000)

```bash
curl -i -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"customerName":"Ada Lovelace","description":"Annual subscription","amount":800000}'
```

```
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
```

```json
{
  "id": "acead78a-d94e-4233-8ca1-f4c5485a6ac3",
  "customerName": "Ada Lovelace",
  "description": "Annual subscription",
  "amount": 800000,
  "status": "PAID",
  "createdAt": "2026-08-19T23:24:49.892Z"
}
```

### Crear una orden rechazada (monto 1500000)

```bash
curl -i -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"customerName":"Grace Hopper","description":"Enterprise plan","amount":1500000}'
```

```
HTTP/1.1 201 Created
```

```json
{
  "id": "55ec7379-b1ae-401f-8309-546e18725654",
  "customerName": "Grace Hopper",
  "description": "Enterprise plan",
  "amount": 1500000,
  "status": "PAYMENT_FAILED",
  "createdAt": "2026-08-19T23:24:50.380Z"
}
```

### Consultar una orden

```bash
curl -i http://localhost:3000/orders/acead78a-d94e-4233-8ca1-f4c5485a6ac3
```

```
HTTP/1.1 200 OK
```

```json
{
  "id": "acead78a-d94e-4233-8ca1-f4c5485a6ac3",
  "customerName": "Ada Lovelace",
  "description": "Annual subscription",
  "amount": 800000,
  "status": "PAID",
  "createdAt": "2026-08-19T23:24:49.892Z"
}
```

### Consultar un pago

```bash
curl -i http://localhost:8080/payments/44e0795f-5396-4c01-8858-b5685c01e857
```

```
HTTP/1.1 200 OK
```

```json
{
  "paymentId": "44e0795f-5396-4c01-8858-b5685c01e857",
  "orderId": "acead78a-d94e-4233-8ca1-f4c5485a6ac3",
  "status": "APPROVED"
}
```

### Orden inexistente

```bash
curl -i http://localhost:3000/orders/00000000-0000-0000-0000-000000000000
```

```
HTTP/1.1 404 Not Found
```

```json
{
  "code": "ORDER_NOT_FOUND",
  "message": "Order 00000000-0000-0000-0000-000000000000 was not found",
  "timestamp": "2026-08-19T23:29:10.079Z"
}
```

### Validación fallida

```bash
curl -i -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"customerName":"","description":"Annual subscription","amount":-5}'
```

```
HTTP/1.1 400 Bad Request
```

```json
{
  "code": "INVALID_ORDER",
  "message": "customerName should not be empty, amount must be a positive number",
  "timestamp": "2026-08-20T00:23:21.589Z"
}
```

## Pruebas

Ambos servicios se prueban con pruebas unitarias puras sobre los casos de uso, con dobles escritos a mano. No requieren base de datos ni levantar el contexto del framework: que corran sin infraestructura es la demostración de que la arquitectura hexagonal está bien construida.

`order-service` (13 pruebas):

```bash
cd order-service
npm test
```

`payment-service` (12 pruebas):

```bash
cd payment-service
./mvnw test
```

## Colección de Postman

El repositorio incluye una colección lista para importar en `postman/technical-test.postman_collection.json`, en formato Collection v2.1. Cubre los trece escenarios de ambos servicios, incluidos los casos de error, con asserts sobre el código HTTP y el cuerpo de la respuesta.

Para importarla: en Postman, `Import` y seleccionar el archivo, o arrastrarlo a la ventana. La colección trae sus propias variables, así que no hace falta crear un environment:

| Variable | Valor por defecto |
|---|---|
| `orderServiceUrl` | `http://localhost:3000` |
| `paymentServiceUrl` | `http://localhost:8080` |
| `orderId` | vacía, la llena el primer request |
| `paymentId` | vacía, la llena el primer request de pagos |

Para ejecutarla completa: botón derecho sobre la colección, `Run collection`, y `Run Technical Test - Orders and Payments` en el Collection Runner. Los requests están ordenados para correr de arriba a abajo sin intervención manual, porque los que guardan `orderId` y `paymentId` van antes de los que las consumen.

También se puede ejecutar desde la línea de comandos:

```bash
npx newman run postman/technical-test.postman_collection.json
```

## Decisiones de diseño

### Si payment-service está caído, la orden queda en PENDING

`HttpPaymentGateway` traduce cualquier fallo de red, timeout o respuesta no exitosa a `PaymentGatewayUnavailableError`. `CreateOrderService` captura únicamente ese error y devuelve la orden tal como quedó persistida: en `PENDING`, con respuesta `201`.

Marcarla como `PAYMENT_FAILED` colapsaría dos situaciones que no son la misma: un rechazo real del pago y una indisponibilidad técnica del servicio que lo evalúa. Los estados permitidos por el enunciado no incluyen uno para "no evaluado", así que `PENDING` es la lectura honesta del estado del sistema.

### payment-service no valida la existencia de la orden

Consultar la tabla de órdenes desde `payment-service` violaría la independencia de las bases de datos, y el enunciado no define un callback ni un mecanismo de consulta inversa. `payment-service` valida lo que le corresponde: que el `orderId` venga presente y que el `amount` sea mayor que cero.

### La tabla orders no guarda paymentId

El enunciado pide los campos mínimos de la orden. Guardar el identificador del pago introduciría un acoplamiento que nadie solicitó y que no se usa en ningún flujo.

### Una instancia de PostgreSQL con dos bases separadas

`orders_db` y `payments_db` son bases distintas, con esquemas independientes y sin claves foráneas entre ellas, sobre un único contenedor de PostgreSQL. Cada servicio solo conoce su propia base. Esto respeta la independencia de datos y simplifica la ejecución local.

### El paquete de dobles de prueba de payment-service se llama testdouble

`double` es una palabra reservada de Java y no puede nombrar un paquete, por lo que en `payment-service` el paquete es `com.technicaltest.payment.testdouble`. En `order-service`, donde no existe ese conflicto, la carpeta se llama `test/double/`.

### El dominio de order-service usa randomUUID de node:crypto

En lugar del paquete `uuid`, el modelo `Order` genera su identificador con `randomUUID` de `node:crypto`. Es biblioteca estándar de la plataforma, así que `domain/` queda sin ninguna dependencia externa, que es exactamente lo que exige la capa.

## Arquitectura hexagonal

### Las tres capas

**`domain/`** contiene el modelo de negocio, sus invariantes, sus transiciones de estado, los errores de dominio y los puertos. No importa nada de ningún framework: en TypeScript es TypeScript puro más `node:crypto`, y en Java es JDK puro (`UUID`, `BigDecimal`, `Instant`). Es el centro del hexágono y no sabe que existen HTTP ni bases de datos.

**`application/`** contiene los casos de uso. Son clases planas, sin decoradores ni anotaciones, que reciben sus dependencias por constructor tipadas contra los puertos de salida. Orquestan el flujo pero no contienen reglas de negocio: la decisión de aprobar o rechazar vive en `PaymentApprovalPolicy` y las transiciones de estado son métodos de `Order`.

**`infrastructure/`** contiene los adaptadores. Es la única capa que conoce NestJS, TypeORM, Quarkus, JPA y HTTP: controllers y resources, entidades de persistencia, repositorios, el cliente HTTP, los traductores de error a HTTP y el cableado de dependencias.

### Regla de dependencias

Las dependencias apuntan siempre hacia adentro:

```
infrastructure  ->  application  ->  domain
       |                                ^
       +--------------------------------+
```

`domain` no depende de nadie. `application` depende solo de `domain`. `infrastructure` depende de ambas, y nadie depende de `infrastructure`. La inversión se logra porque los casos de uso se tipan contra interfaces declaradas en `domain/port/out/`, cuyas implementaciones concretas viven en `infrastructure/` y se inyectan en el arranque: `infrastructure/config/order.module.ts` en NestJS y `infrastructure/config/UseCaseProducer.java` en Quarkus son los únicos lugares donde se instancian los casos de uso.

Los controllers dependen de los puertos de entrada (`domain/port/in/`), nunca de la clase concreta del caso de uso. Los DTOs no cruzan capas: los DTOs REST viven en `infrastructure/rest/dto/`, los del cliente HTTP en `infrastructure/client/dto/`, y la conversión a tipos de dominio ocurre en mappers de infraestructura.

### Doble modelo

El modelo de dominio y la entidad de persistencia son clases distintas, unidas por un mapper explícito:

| Dominio | Persistencia | Mapper |
|---|---|---|
| `Order` (POJO puro) | `OrderOrmEntity` (decoradores de TypeORM) | `OrderPersistenceMapper` |
| `Payment` (POJO puro) | `PaymentEntity` (anotaciones JPA) | `PaymentPersistenceMapper` |

El modelo de dominio nunca lleva decoradores de ORM y la entidad de persistencia nunca se usa como modelo de dominio. El costo es un mapeo manual campo por campo; el beneficio es que el modelo de negocio puede evolucionar sin que lo condicione el esquema de la tabla, y que el dominio se puede probar sin ORM.

### Estructura de carpetas

`order-service`:

```
src/
├── domain/
│   ├── model/                  Order, OrderStatus, PaymentResult
│   ├── error/                  DomainError y errores de dominio
│   └── port/
│       ├── in/                 CreateOrderUseCase, GetOrderUseCase
│       └── out/                OrderRepositoryPort, PaymentGatewayPort
├── application/
│   └── usecase/                CreateOrderService, GetOrderService
├── infrastructure/
│   ├── rest/                   OrderController, DTOs, mapper, exception filter
│   ├── persistence/            TypeOrmOrderRepository, OrderOrmEntity, mapper
│   ├── client/                 HttpPaymentGateway y sus DTOs
│   └── config/                 tokens, database.config y los tres módulos
├── app.module.ts
└── main.ts
test/
├── create-order.service.spec.ts
├── get-order.service.spec.ts
└── double/                     InMemoryOrderRepository, FakePaymentGateway
```

`payment-service`:

```
src/main/java/com/technicaltest/payment/
├── domain/
│   ├── model/                  Payment, PaymentStatus
│   ├── policy/                 PaymentApprovalPolicy
│   ├── exception/              DomainException y excepciones de dominio
│   └── port/
│       ├── in/                 ProcessPaymentUseCase, ProcessPaymentCommand, GetPaymentUseCase
│       └── out/                PaymentRepositoryPort
├── application/
│   └── usecase/                ProcessPaymentService, GetPaymentService
└── infrastructure/
    ├── rest/                   PaymentResource, DTOs, mapper, exception mappers
    ├── persistence/            PaymentRepositoryAdapter, PaymentEntity, mapper
    └── config/                 UseCaseProducer
src/test/java/com/technicaltest/payment/
├── application/usecase/        ProcessPaymentServiceTest, GetPaymentServiceTest
└── testdouble/                 InMemoryPaymentRepository
```

`payment-service` no tiene carpeta `client/` porque no consume a ningún otro servicio.

## Manejo de errores

Los dos servicios responden el mismo formato de error:

```json
{
  "code": "ORDER_NOT_FOUND",
  "message": "Order 00000000-0000-0000-0000-000000000000 was not found",
  "timestamp": "2026-08-19T23:29:10.079Z"
}
```

El dominio y la aplicación lanzan errores de dominio; la traducción a HTTP ocurre únicamente en el borde, en `DomainExceptionFilter` (NestJS) y en los `ExceptionMapper` de JAX-RS (Quarkus).

| Código | HTTP | Origen |
|---|---|---|
| `INVALID_ORDER` | 400 | Invariante de `Order`, validación del DTO o identificador con formato inválido en `order-service` |
| `INVALID_PAYMENT` | 400 | Invariante de `Payment` o validación del DTO en `payment-service` |
| `ORDER_NOT_FOUND` | 404 | `GET /orders/{id}` sobre un id inexistente |
| `PAYMENT_NOT_FOUND` | 404 | `GET /payments/{id}` sobre un id inexistente |
| `NOT_FOUND` | 404 | Ruta inexistente en cualquiera de los dos servicios |
| `INTERNAL_ERROR` | 500 | Cualquier excepción no controlada |

El handler de 500 responde siempre un mensaje genérico fijo: nunca expone stack traces ni el mensaje interno de la excepción original.
