# Backend Architecture Rules

## Module Structure
- `app/modules/<module>/` — each module is a **bounded context** for business logic and API
- Large modules organize by **feature** (sub-domain/feature), then by layer: `operations/`, `services/`, `queries/`, `serializers/`, `api.rb`
- Small modules (1-2 features) can stay flat with layers directly under module root
- **Models and persistence stay in Rails convention** (`app/models/`, `db/migrate/`) — domain entities are shared across modules, not owned by one

```
app/modules/order/
 api.rb                                # Order::API < Grape::API (routes definition only)
 placement/                            # Feature / Sub-module
   api.rb                              #   Order::Placement::API
   operations/                         #   Application Use Case Layer (Self-contained)
     place_order_operation.rb          #   Order::Placement::Operations::PlaceOrderOperation
     order_search_operation.rb         #   Order::Placement::Operations::OrderSearchOperation
   services/                           #   ONLY for Shared Domain Logic across multiple operations
     reusable_domain_calculator.rb     #   Order::Placement::Services::ReusableDomainCalculator
   queries/                            #   ONLY for Reusable Pure ActiveRecord::Relation Scopes
     orders_scope_query.rb             #   Order::Placement::Queries::OrdersScopeQuery
   serializers/                        #   Response Formatting / Presenters
     order_serializer.rb               #   Order::Placement::Serializers::OrderSerializer
```

```
app/models/order.rb                     # ActiveRecord — Rails convention
db/migrate/xxx_create_orders.rb
```

**Namespace:** `Module::Feature::Layer::Class` (e.g. `Order::Placement::Operations::PlaceOrderOperation`)

---

## Layer Rules & Responsibilities

| Layer | Location | Responsibility & Rules |
|---|---|---|
| **Grape API** (`api.rb`) | `app/modules/<m>/` | Routing, authentication helpers, HTTP param schema definition. **NO business logic, NO direct query/service calls**. 1-line delegation to Operations. |
| **Operations** | `app/modules/<m>/operations/` | **Application Boundary / Use Case Layer (Self-contained)**. Accepts request context (`current_user`, `params`), validates request input, executes use case logic directly (or coordinates shared services / pure queries), applies pagination on Relations (`.page().per()`), invokes Serializers, and returns standardized `{ status: true/false, code: Integer, data: ..., message: ... }`. |
| **Services** | `app/modules/<m>/services/` | **Shared Domain Services ONLY**. Exists ONLY when domain logic is shared across 2 or more Operations (e.g. `Crud::UpdateImages`, `AfterCreateHandler`). No 1-to-1 redundant pass-through services. |
| **Queries** | `app/modules/<m>/queries/` | **Reusable Pure ActiveRecord Scopes ONLY**. Exists ONLY when an `ActiveRecord::Relation` scope is reused across multiple places. **MUST return pure `ActiveRecord::Relation`**. **NEVER return response Hashes (`{ success: ... }` / `{ status: ... }`) and NEVER apply pagination**. Single-record finders or one-off lookups belong directly in Operations. |
| **Serializers / Presenters** | `app/modules/<m>/serializers/` | Data presentation formatters / Entities (Grape::Entity, SimpleDelegator). Formats domain objects into JSON payloads. |
| **Models** | `app/models/` | ActiveRecord data models, associations, scopes, basic validations. Shared across bounded contexts. |

---

## Dependency Direction & Code Flow

```
                     ┌────────────────────────────────────────┐
                     │            Grape API Router            │
                     │  (Chỉ khai báo Route & Params Schema)  │
                     └───────────────────┬────────────────────┘
                                         │ 1-line delegation
                                         ▼
                     ┌────────────────────────────────────────┐
                     │            Operations Layer            │
                     │  - Handles complete use case flow      │
                     │  - Validates inputs & single lookups   │
                     │  - Calls shared services / pure queries│
                     │  - Applies pagination & formats response│
                     └──────────────┬──────────────────┬──────┘
                                    │                  │
              [Shared Domain Logic] │                  │   [Reusable AR Relations]
                                    ▼                  ▼
                       ┌─────────────────┐   ┌─────────────────┐
                       │ Shared Services │   │  Domain Queries │
                       │(Multi-consumer) │   │ (Pure AR Rel)   │
                       └────────┬────────┘   └────────┬────────┘
                                │                     │
                                └──────────┬──────────┘
                                           ▼
                              ┌────────────────────────┐
                              │ Presenters/Serializers │
                              └────────────────────────┘
                                           │
                                           ▼
                              ┌────────────────────────┐
                              │      app/models/       │
                              └────────────────────────┘
```

---

## Forbidden
- ❌ **Business logic directly in Grape API layer**
- ❌ **Direct Query or Service calls from Grape API** — must always go through an `Operation`
- ❌ **Redundant 1-to-1 pass-through Services or Queries** — if not reused, logic belongs directly in the Operation
- ❌ **Returning response hashes (`{ success: ... }` / `{ status: ... }`) from Query objects** — Queries must only return pure `ActiveRecord::Relation`
- ❌ **Pagination directly inside Query objects** — Query returns pure `ActiveRecord::Relation`, pagination is applied in `Operation`
- ❌ **Direct ActiveRecord model queries in Grape API** — must go through Operation
- ❌ **Cross-module table joins** or accessing internal tables without public interfaces
- ❌ **Calling internal layers of another module** — use `Public::` interface
