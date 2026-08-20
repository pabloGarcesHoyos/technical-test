# order-service

Servicio de órdenes. Crea órdenes, solicita el pago a `payment-service` y actualiza el estado de la orden según la respuesta. Implementa arquitectura hexagonal.

Stack: Node.js 20, NestJS 11, TypeScript, TypeORM, PostgreSQL.

## Requisitos

- Node.js 20 o superior
- npm 10
- PostgreSQL 16 con la base `orders_db` creada
- `payment-service` disponible en la URL configurada

## Variables de entorno

Copiar `.env.example` a `.env` y ajustar si hace falta. Todas tienen valor por defecto.

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto HTTP del servicio | `3000` |
| `DB_HOST` | Host de PostgreSQL | `localhost` |
| `DB_PORT` | Puerto de PostgreSQL | `5432` |
| `DB_USER` | Usuario de PostgreSQL | `postgres` |
| `DB_PASSWORD` | Contraseña de PostgreSQL | `postgres` |
| `DB_NAME` | Base de datos | `orders_db` |
| `PAYMENT_SERVICE_URL` | URL base de `payment-service` | `http://localhost:8080` |
| `PAYMENT_SERVICE_TIMEOUT_MS` | Timeout de la llamada al pago, en milisegundos | `5000` |

## Base de datos

La configuración de TypeORM está en `src/infrastructure/config/database.config.ts` y lee las variables anteriores. `synchronize` está activo, por lo que la tabla `orders` se crea al arrancar. No se usan migraciones.

Tabla `orders`:

| Columna | Tipo |
|---|---|
| `id` | `uuid`, clave primaria, generada por el dominio |
| `customer_name` | `varchar(255)` |
| `description` | `varchar(255)` |
| `amount` | `numeric(15,2)` |
| `status` | `varchar(32)`, uno de `PENDING`, `PAID`, `PAYMENT_FAILED` |
| `created_at` | `timestamptz` |

El monto se guarda como `numeric(15,2)`. Como el driver de PostgreSQL devuelve `numeric` en forma de `string`, la columna declara un `transformer` explícito que convierte a `number` al leer. El DTO de entrada acepta como máximo dos decimales, los mismos que guarda la columna, para que no haya redondeo silencioso entre lo que envía el cliente y lo que queda almacenado.

## Ejecución

Instalar dependencias:

```bash
npm install
```

Desarrollo con recarga automática:

```bash
npm run start:dev
```

Compilar y ejecutar el build:

```bash
npm run build
npm run start:prod
```

Con Docker, desde la raíz del repositorio:

```bash
docker compose up --build order-service
```

## Pruebas

```bash
npm test
```

13 pruebas unitarias sobre los casos de uso, con dobles escritos a mano en `test/double/`. No usan `TestingModule` de NestJS, ni base de datos, ni mocks de jest: instancian directamente `CreateOrderService` y `GetOrderService` pasándoles un repositorio en memoria y un gateway de pago falso configurable en tres modos (`APPROVED`, `REJECTED`, `UNAVAILABLE`).

Cobertura:

```bash
npm run test:cov
```

## Endpoints

Swagger UI: `http://localhost:3000/api`

### POST /orders

```bash
curl -i -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"customerName":"Ada Lovelace","description":"Annual subscription","amount":800000}'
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

Responde `201`. El `status` es `PAID` si el pago fue aprobado, `PAYMENT_FAILED` si fue rechazado, y `PENDING` si `payment-service` no estaba disponible.

### GET /orders/{id}

```bash
curl -i http://localhost:3000/orders/acead78a-d94e-4233-8ca1-f4c5485a6ac3
```

Responde `200` con el mismo cuerpo, o `404` con código `ORDER_NOT_FOUND` si el id no existe.

### Errores

| Código | HTTP | Cuándo |
|---|---|---|
| `INVALID_ORDER` | 400 | Validación del DTO, invariante de `Order` o identificador con formato inválido |
| `ORDER_NOT_FOUND` | 404 | Consulta de una orden inexistente |
| `NOT_FOUND` | 404 | Ruta inexistente |
| `INTERNAL_ERROR` | 500 | Cualquier excepción no controlada |

## Colección de Postman

La carpeta `postman/` en la raíz del repositorio contiene `technical-test.postman_collection.json`, con los ocho escenarios de este servicio en la carpeta "Order Service" más los de pagos. Se importa desde Postman con `Import` y se ejecuta completa con `Run collection` en el Collection Runner; la variable `orderServiceUrl` apunta por defecto a `http://localhost:3000`.

Desde la línea de comandos, en la raíz del repositorio:

```bash
npx newman run postman/technical-test.postman_collection.json
```

## Estructura de carpetas

```
src/
├── domain/
│   ├── model/
│   │   ├── order.ts
│   │   ├── order-status.ts
│   │   └── payment-result.ts
│   ├── error/
│   │   ├── domain.error.ts
│   │   ├── order-not-found.error.ts
│   │   ├── invalid-order.error.ts
│   │   └── payment-gateway-unavailable.error.ts
│   └── port/
│       ├── in/
│       │   ├── create-order.use-case.ts
│       │   └── get-order.use-case.ts
│       └── out/
│           ├── order-repository.port.ts
│           └── payment-gateway.port.ts
├── application/
│   └── usecase/
│       ├── create-order.service.ts
│       └── get-order.service.ts
├── infrastructure/
│   ├── rest/
│   │   ├── order.controller.ts
│   │   ├── dto/
│   │   ├── mapper/
│   │   └── exception/
│   ├── persistence/
│   │   ├── typeorm-order.repository.ts
│   │   ├── entity/
│   │   └── mapper/
│   ├── client/
│   │   ├── http-payment.gateway.ts
│   │   └── dto/
│   └── config/
│       ├── tokens.ts
│       ├── database.config.ts
│       ├── persistence.module.ts
│       ├── payment-client.module.ts
│       └── order.module.ts
├── app.module.ts
└── main.ts
```

### domain

TypeScript puro, sin ninguna dependencia de framework. La única importación externa es `randomUUID` de `node:crypto`, que es biblioteca estándar de la plataforma.

`Order` tiene constructor privado y dos factories: `create`, que valida las invariantes (nombre y descripción no vacíos tras `trim`, monto mayor que cero), genera el id y nace en `PENDING`; y `restore`, que rehidrata desde persistencia sin validar. El estado solo cambia por `markAsPaid()` y `markAsPaymentFailed()`, válidos únicamente desde `PENDING`; cualquier otra transición lanza `InvalidOrderError`.

`port/in/` declara los puertos de entrada que consume el controller. `port/out/` declara los puertos de salida que implementa la infraestructura: el repositorio y el gateway de pago. `PaymentGatewayPort` devuelve `PaymentResult`, un tipo de dominio, no el DTO de la respuesta HTTP.

### application

Los dos casos de uso son clases planas, sin `@Injectable` ni ningún decorador, que reciben sus dependencias por constructor tipadas contra los puertos.

`CreateOrderService` persiste la orden en `PENDING` antes de llamar al gateway; si el gateway lanza `PaymentGatewayUnavailableError` lo captura con `instanceof`, devuelve la orden en `PENDING` y no relanza. Cualquier otro error se relanza. Nunca asigna el estado directamente: siempre invoca los métodos de transición del modelo.

`GetOrderService` lanza `OrderNotFoundError` cuando el repositorio devuelve `null`.

### infrastructure

Única capa que conoce NestJS, TypeORM y HTTP.

`rest/` expone `OrderController`, que inyecta los casos de uso por token con `@Inject` y los tipa contra las interfaces de `domain/port/in/`, nunca contra las clases concretas. Los DTOs de request se validan con `class-validator` mediante el `ValidationPipe` global. `DomainExceptionFilter` es el único lugar donde un error se convierte en respuesta HTTP.

`persistence/` contiene `OrderOrmEntity`, que es una clase distinta del modelo de dominio, y `OrderPersistenceMapper`, que traduce en ambos sentidos campo por campo. `TypeOrmOrderRepository` implementa el puerto de salida y nunca deja escapar la entidad de persistencia.

`client/` contiene `HttpPaymentGateway`, que traduce cualquier fallo de red, timeout o respuesta no exitosa a `PaymentGatewayUnavailableError`, de modo que ningún error de axios cruza hacia la aplicación. Sus DTOs no salen de la carpeta.

`config/` resuelve todo el cableado. `order.module.ts` es el único lugar donde se instancian `CreateOrderService` y `GetOrderService`, mediante `useFactory` inyectando los tokens de los puertos.
