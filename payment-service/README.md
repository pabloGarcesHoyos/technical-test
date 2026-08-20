# payment-service

Servicio de pagos. Evalúa el monto de un pago contra su política de aprobación, lo registra y devuelve `APPROVED` o `REJECTED`. Implementa arquitectura hexagonal.

Stack: Java 17, Quarkus 3.38, Hibernate ORM con Panache, PostgreSQL.

## Requisitos

- JDK 17
- PostgreSQL 16 con la base `payments_db` creada
- Maven no es necesario: el proyecto incluye el Maven Wrapper (`mvnw`)

## Variables de entorno

Todas tienen valor por defecto, definido en `src/main/resources/application.properties`.

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `DB_HOST` | Host de PostgreSQL | `localhost` |
| `DB_PORT` | Puerto de PostgreSQL | `5432` |
| `DB_USER` | Usuario de PostgreSQL | `postgres` |
| `DB_PASSWORD` | Contraseña de PostgreSQL | `postgres` |
| `DB_NAME` | Base de datos | `payments_db` |
| `QUARKUS_HTTP_PORT` | Puerto HTTP del servicio | `8080` |

## Base de datos

La URL JDBC se compone a partir de `DB_HOST`, `DB_PORT` y `DB_NAME`. `quarkus.hibernate-orm.schema-management.strategy=update` crea la tabla `payments` al arrancar. No se usan migraciones.

Tabla `payments`:

| Columna | Tipo |
|---|---|
| `id` | `uuid`, clave primaria, generada por el dominio |
| `order_id` | `uuid`, no nulo |
| `amount` | `numeric(15,2)`, no nulo |
| `status` | `varchar`, `APPROVED` o `REJECTED` |
| `created_at` | `timestamptz`, no nulo |

El monto se maneja siempre como `BigDecimal`, nunca como `double` ni `float`, y las comparaciones usan `compareTo`. El DTO de entrada acepta como máximo dos decimales, los mismos que guarda la columna, para que no haya redondeo silencioso entre lo que envía el cliente y lo que queda almacenado.

## Ejecución

Desarrollo con recarga automática:

```bash
./mvnw quarkus:dev
```

Empaquetar y ejecutar:

```bash
./mvnw package
java -jar target/quarkus-app/quarkus-run.jar
```

Con Docker, desde la raíz del repositorio:

```bash
docker compose up --build payment-service
```

## Pruebas

```bash
./mvnw test
```

12 pruebas unitarias sobre los casos de uso, con un repositorio en memoria escrito a mano en `testdouble/`. No usan `@QuarkusTest`, ni base de datos, ni Mockito: instancian directamente `ProcessPaymentService` y `GetPaymentService`.

Los casos cubren el umbral de aprobación por ambos lados (`800000` aprobado, `1500000` rechazado, `1000000` aprobado por ser inclusivo, `1000000.01` rechazado) y las invariantes del modelo (monto cero, negativo o nulo, y `orderId` nulo).

El paquete se llama `testdouble` y no `double` porque `double` es palabra reservada de Java y no puede nombrar un paquete.

## Endpoints

Swagger UI: `http://localhost:8080/swagger-ui`
Especificación OpenAPI: `http://localhost:8080/openapi`

### POST /payments

```bash
curl -i -X POST http://localhost:8080/payments \
  -H "Content-Type: application/json" \
  -d '{"orderId":"acead78a-d94e-4233-8ca1-f4c5485a6ac3","amount":800000}'
```

```json
{
  "paymentId": "44e0795f-5396-4c01-8858-b5685c01e857",
  "orderId": "acead78a-d94e-4233-8ca1-f4c5485a6ac3",
  "status": "APPROVED"
}
```

Responde `201`. Con un monto mayor que `1000000` el `status` es `REJECTED`, y también responde `201`: un pago rechazado es un resultado válido del negocio, no un error de la petición.

### GET /payments/{id}

```bash
curl -i http://localhost:8080/payments/44e0795f-5396-4c01-8858-b5685c01e857
```

Responde `200` con el mismo cuerpo, o `404` con código `PAYMENT_NOT_FOUND` si el id no existe.

### Errores

| Código | HTTP | Cuándo |
|---|---|---|
| `INVALID_PAYMENT` | 400 | Validación del DTO o invariante de `Payment` |
| `PAYMENT_NOT_FOUND` | 404 | Consulta de un pago inexistente |
| `NOT_FOUND` | 404 | Ruta inexistente o identificador con formato inválido |
| `INTERNAL_ERROR` | 500 | Cualquier excepción no controlada |

## Colección de Postman

La carpeta `postman/` en la raíz del repositorio contiene `technical-test.postman_collection.json`, con los cinco escenarios de este servicio en la carpeta "Payment Service" más los de órdenes. Se importa desde Postman con `Import` y se ejecuta completa con `Run collection` en el Collection Runner; la variable `paymentServiceUrl` apunta por defecto a `http://localhost:8080`.

Desde la línea de comandos, en la raíz del repositorio:

```bash
npx newman run postman/technical-test.postman_collection.json
```

## Estructura de carpetas

```
src/main/java/com/technicaltest/payment/
├── domain/
│   ├── model/
│   │   ├── Payment.java
│   │   └── PaymentStatus.java
│   ├── policy/
│   │   └── PaymentApprovalPolicy.java
│   ├── exception/
│   │   ├── DomainException.java
│   │   ├── PaymentNotFoundException.java
│   │   └── InvalidPaymentException.java
│   └── port/
│       ├── in/
│       │   ├── ProcessPaymentUseCase.java
│       │   ├── ProcessPaymentCommand.java
│       │   └── GetPaymentUseCase.java
│       └── out/
│           └── PaymentRepositoryPort.java
├── application/
│   └── usecase/
│       ├── ProcessPaymentService.java
│       └── GetPaymentService.java
└── infrastructure/
    ├── rest/
    │   ├── PaymentResource.java
    │   ├── dto/
    │   ├── mapper/
    │   └── exception/
    ├── persistence/
    │   ├── PaymentRepositoryAdapter.java
    │   ├── PaymentPanacheRepository.java
    │   ├── entity/
    │   └── mapper/
    └── config/
        └── UseCaseProducer.java
```

### domain

Solo JDK: `UUID`, `BigDecimal` e `Instant`. Ningún import de `jakarta`, `io.quarkus`, `com.fasterxml` ni `org.hibernate`, y ninguna anotación.

`Payment` es inmutable, con constructor privado y solo getters. `Payment.evaluate(orderId, amount, policy)` valida las invariantes (`orderId` no nulo, `amount` mayor que cero), aplica la política y devuelve el pago ya con su estado; `Payment.restore(...)` rehidrata desde persistencia sin validar.

`PaymentApprovalPolicy` guarda el umbral como constante del dominio: `amount <= 1000000` es `APPROVED`, por encima es `REJECTED`. La regla de negocio vive aquí, no en el caso de uso ni en el resource.

`DomainException` es la base con el campo `code` que consumen los `ExceptionMapper` para elegir el HTTP correspondiente.

### application

Los dos casos de uso son clases planas, sin `@ApplicationScoped`, `@Inject` ni `@Transactional`, que reciben sus dependencias por constructor tipadas contra los puertos.

`ProcessPaymentService` construye el pago con `Payment.evaluate(...)` y lo persiste a través del puerto, devolviendo lo que retorna el repositorio. `GetPaymentService` lanza `PaymentNotFoundException` cuando el `Optional` viene vacío.

### infrastructure

Única capa que conoce Quarkus, JPA y JAX-RS.

`rest/` expone `PaymentResource`, que inyecta los casos de uso por constructor tipados contra las interfaces de `domain/port/in/`. Los tres `ExceptionMapper` traducen a HTTP: `DomainExceptionMapper` resuelve el status a partir del `code`, `ValidationExceptionMapper` convierte las violaciones de Bean Validation en un `400` con código `INVALID_PAYMENT` y mensaje legible, y `UnexpectedExceptionMapper` responde `500` con un mensaje genérico fijo, sin filtrar stack traces.

`persistence/` contiene `PaymentEntity`, que es una clase distinta del modelo de dominio, y `PaymentPersistenceMapper`, que traduce en ambos sentidos campo por campo, sin Lombok ni MapStruct. `PaymentRepositoryAdapter` implementa el puerto de salida sobre `PaymentPanacheRepository` y nunca deja escapar la entidad.

`config/UseCaseProducer.java` es el único lugar donde se instancian los casos de uso, mediante métodos `@Produces` que devuelven los tipos de los puertos.

No existe carpeta `client/` porque este servicio no consume a ningún otro.
