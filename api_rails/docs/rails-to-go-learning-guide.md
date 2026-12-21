# Cẩm nang Học tập Go & Kiến trúc Modular Monolith cho Senior Ruby on Rails Engineer

> **Đối tượng:** Senior Ruby on Rails Engineer đã vững kiến trúc web, REST API, SQL, ActiveRecord, RSpec, Background Jobs — nay chuyển dịch sang techstack Go chuẩn production dựa trên bản thiết kế [golang-architecture.md](./golang-architecture.md).
>
> **Mục tiêu:** Không dạy lại kiến thức backend cơ bản. Tập trung giải thích **sự thay đổi tư duy (Mental Model Shift)**, lý do đằng sau từng quyết định kiến trúc trong `golang-architecture.md`, so sánh trực tiếp Rails ↔ Go, những cái bẫy Senior Rails hay vấp phải, và **lộ trình thực chiến 4 tuần** gắn thẳng vào quá trình migrate `ob_v2`.

---

## Mục lục

1. [Phần 1: Đổi hệ tư duy — Từ "Rails Magic" sang "Go Explicitness"](#phần-1-đổi-hệ-tư-duy--từ-rails-magic-sang-go-explicitness)
2. [Phần 2: 6 Trụ cột Kiến trúc đã dùng trong `golang-architecture.md`](#phần-2-6-trụ-cột-kiến-trúc-đã-dùng-trong-golang-architecturemd)
   - [Trụ cột 1: Modular Monolith, Package Boundaries & Manual DI](#trụ-cột-1-modular-monolith-package-boundaries--manual-di)
   - [Trụ cột 2: Gin HTTP Layer, Explicit DTOs & Centralized Error Mapping](#trụ-cột-2-gin-http-layer-explicit-dtos--centralized-error-mapping)
   - [Trụ cột 3: Từ ActiveRecord sang SQL-First (`pgx/v5` + `sqlc` + `goose`)](#trụ-cột-3-từ-activerecord-sang-sql-first-pgxv5--sqlc--goose)
   - [Trụ cột 4: Từ Sidekiq/SolidQueue sang River Transactional Jobs & Dual Binary](#trụ-cột-4-từ-sidekiqsolidqueue-sang-river-transactional-jobs--dual-binary)
   - [Trụ cột 5: Production Hardening & Ops trong Go](#trụ-cột-5-production-hardening--ops-trong-go)
   - [Trụ cột 6: Testing Pyramid (`testing` + `testify` + `mockery` + `rivertest`) & `depguard`](#trụ-cột-6-testing-pyramid-testing--testify--mockery--rivertest--depguard)
3. [Phần 3: Top 10 "Thói quen Rails" gây bẫy khi viết Go](#phần-3-top-10-thói-quen-rails-gây-bẫy-khi-viết-go)
4. [Phần 4: Lộ trình Tự học Thực chiến 4 Tuần (Gắn với `ob_v2`)](#phần-4-lộ-trình-tự-học-thực-chiến-4-tuần-gắn-với-ob_v2)
5. [Phần 5: Tài liệu & Nguồn học Chọn lọc cho Senior](#phần-5-tài-liệu--nguồn-học-chọn-lọc-cho-senior)

---

## Phần 1: Đổi hệ tư duy — Từ "Rails Magic" sang "Go Explicitness"

Điểm khó nhất khi Senior Rails sang Go **không phải cú pháp** (bạn học cú pháp Go trong 2–3 ngày là xong), mà là **gỡ bỏ phản xạ "Convention & Magic"** của Ruby để làm quen với triết lý **"Explicit, Boring, Compile-Time Safe"** của Go.

| Chủ đề | Tư duy Ruby on Rails | Tư duy Go Production | Vì sao Go chọn cách này? |
|---|---|---|---|
| **Thiết kế OOP** | Class inheritance (`< ApplicationRecord`, `< Grape::API`), Modules/Mixins (`include Concern`), Duck typing lúc runtime. | **Struct + Composition + Small Implicit Interfaces** ("Accept interfaces, return structs"). | Không có cây kế thừa sâu hay monkey-patching khó truy vết; trình biên dịch kiểm chứng contract ngay lúc build. |
| **Xử lý lỗi** | `raise` / `rescue` / `rescue_from` (Exceptions làm đứt luồng điều khiển ẩn). | **Errors as Values:** hàm trả `(T, error)`, kiểm tra tường minh `if err != nil`, wrap bằng `fmt.Errorf("...: %w", err)`, kiểm tra bằng `errors.Is` / `errors.As`. | Mọi nhánh lỗi đều hiện rõ trên mặt code; `panic` **chỉ** dùng cho bug lập trình hoặc boot thất bại, không bao giờ dùng cho lỗi nghiệp vụ (`404`/`422`). |
| **Luồng dữ liệu & Lifecycle** | Global thread-local / implicit state (`Current.user`, `ActiveRecord::Base.connection`, `I18n.locale`). | **Explicit `context.Context` là tham số đầu tiên** của mọi hàm I/O (`func Foo(ctx context.Context, ...)`). | Mang deadline, hủy request khi client ngắt kết nối (tự hủy SQL query đang chạy!), và truyền `request_id`/`Actor` an toàn giữa các goroutine. |
| **Dependency & Autoloading** | Zeitwerk tự load mọi class toàn cục; file A gọi thẳng `Book.find(...)` của module B dễ dàng. | **Static imports + cấm Circular Imports tuyệt đối + Manual DI** ở Composition Root (`internal/app/`). | Buộc kiến trúc phải là đồ thị phụ thuộc 1 chiều (DAG); không thể phát sinh phụ thuộc vòng ngầm như trong Rails. |
| **Concurrency** | Multi-process / Multi-thread (Puma workers, GVL/GIL); hiếm khi tự spawn thread trong request. | **Goroutines + Channels + `sync`**, chạy thật trên nhiều CPU core; bắt buộc kiểm chứng bằng `-race`. | Hiệu năng cực cao, footprint RAM cực nhỏ (20–50MB thay vì hàng trăm MB), nhưng phải cực kỳ kỷ luật về race condition & goroutine leak. |
| **JSON & Nil Safety** | `nil`, `[]`, Hash linh hoạt; `ActiveModel::Serializer` dùng reflection. | **Zero Values** (`""`, `0`, `false`, `nil` slice). Lưu ý: `var s []Book` (nil slice) marshal ra JSON `null`, còn `make([]Book, 0)` ra `[]`. | Không reflection nặng, serialize nhanh gấp nhiều lần Ruby, nhưng phải khai báo tường minh từng DTO & xử lý slice rỗng cẩn thận. |

### So sánh nhanh: Error Handling & Context Propagation

**Rails (Exception + Implicit state):**
```ruby
def call(current_user:, id:)
  review = ProductReview.available.find(id) # tự raise RecordNotFound -> rescue_from
  raise ForbiddenError if review.user_id != current_user.id
  review.destroy!
end
```

**Go (Explicit `ctx` + Error as Value):**
```go
func (s *Service) DeleteReview(ctx context.Context, actor contracts.Actor, id int64) error {
	review, err := s.queries.GetReviewByID(ctx, id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return apperr.NotFound("Không tìm thấy review")
		}
		return fmt.Errorf("get review %d: %w", id, err) // wrap giữ cause gốc để log
	}
	if review.UserID != actor.UserID {
		return apperr.Forbidden("Bạn không có quyền xóa review này")
	}
	return s.deleteReviewAndEnqueueRating(ctx, review)
}
```
> **Bài học cốt lõi:** Code Go trông dài hơn vài dòng ở `if err != nil`, nhưng đổi lại bạn nhìn vào 1 hàm là thấy **100% đường đi có thể xảy ra** (không có `before_destroy` ẩn, không có `rescue_from` ở file khác).

---

## Phần 2: 6 Trụ cột Kiến trúc đã dùng trong `golang-architecture.md`

### Trụ cột 1: Modular Monolith, Package Boundaries & Manual DI

#### 1. Tại sao Go cực mạnh cho Modular Monolith?
Trong Rails (`ror-architecture.md`), ta phải đặt luật bằng văn bản: *"Forbidden: Calling internal layers of another module — use `Public::`"*. Nếu dev lỡ gọi `Books::Queries::CatalogBooksQuery` từ module `Reviews`, Rails vẫn chạy bình thường.

Trong Go, ta có **3 lớp tường thành bảo vệ ở mức Compile/Build**:
1. **Thư mục `internal/` (cơ chế gốc của Go compiler):** Mọi package nằm trong `internal/` không thể bị import từ bên ngoài repo.
2. **Tách `internal/contracts/` (Dependency Inversion):**
   - Trong Go, **circular import làm fail biên dịch ngay lập tức** (`books` không thể import `reviews` nếu `reviews` đã import `books`).
   - Giải pháp chuẩn: định nghĩa interface nhẹ tại `internal/contracts/` (ví dụ `contracts.UserReader`, `contracts.BookReader`, `contracts.ReviewStatsReader`).
   - Module `books` implement `contracts.BookReader` trong `books/public.go`. Module `reviews` **chỉ import `internal/contracts`**, không bao giờ import `internal/modules/books`.
3. **Composition Root (`internal/app/api.go` & `internal/app/worker.go`):**
   - Là nơi duy nhất biết đến tất cả các module và "cắm dây" (Manual DI) lúc khởi động app:
     ```go
     // internal/app/api.go
     authMod := auth.New(auth.Deps{Pool: pool, Config: cfg})
     booksMod := books.New(books.Deps{Pool: pool, TxMgr: txMgr, River: riverClient})
     reviewsMod := reviews.New(reviews.Deps{
         Pool:       pool,
         TxMgr:      txMgr,
         River:      riverClient,
         UserReader: authMod.Public(),  // Inject qua interface contracts.UserReader
         BookReader: booksMod.Public(), // Inject qua interface contracts.BookReader
     })
     ```
4. **Linter `depguard` (`.golangci.yml`):** Tự động fail CI nếu bất kỳ file nào trong `modules/A` import `modules/B`, hoặc `handler/` import `store/gen`.

#### 2. Quy tắc "Không tạo lớp trừu tượng thừa" (YAGNI từ `ror-architecture.md` → Go)
- Rails tách `operations/` (use case) và `services/` (shared domain logic).
- Sang Go, gom chung vào `internal/modules/<m>/service/` với quy ước **1 file = 1 Use Case** (`list_books.go`, `add_my_book.go`), chỉ tách helper/domain file (`slug_generator.go`) khi **≥ 2 use cases cùng dùng**.
- Tránh bẫy "Java-style Clean Architecture" trong Go (tạo 4 tầng `Controller -> UseCase -> Service -> Repository` chỉ để truyền dữ liệu qua lại 1-1).

---

### Trụ cột 2: Gin HTTP Layer, Explicit DTOs & Centralized Error Mapping

#### 1. Mapping `Grape::API` → `Gin Handler`
- **Strong Params / Grape `params`** → Struct kèm tag `json` / `form` / `uri` và `binding:"..."` (sử dụng `go-playground/validator`):
  ```go
  type CreateReviewRequest struct {
      BookSlug   string `json:"book_slug"`
      ProductKey string `json:"product_key"`
      BookID     int64  `json:"book_id"`
      Title      string `json:"title" binding:"omitempty,max=255"`
      Content    string `json:"content" binding:"required,min=1"`
      VoteStar   int32  `json:"vote_star" binding:"omitempty,min=0,max=5"`
  }
  ```
- **1-Line Delegation:** Handler chỉ làm đúng 3 việc: (1) Bind & validate input, (2) gọi 1 hàm trong `service/`, (3) trả JSON qua `httpkit`:
  ```go
  func (h *ReviewHandler) Create(c *gin.Context) {
      var req CreateReviewRequest
      if err := c.ShouldBindJSON(&req); err != nil {
          httpkit.ValidationError(c, err)
          return
      }
      actor := middleware.MustActor(c.Request.Context())
      res, err := h.svc.CreateReview(c.Request.Context(), actor, req.ToInput())
      if err != nil {
          httpkit.Error(c, err)
          return
      }
      httpkit.Created(c, toReviewDTO(res), "Đã đăng review")
  }
  ```

#### 2. Tại sao tách biệt DB Model (`sqlc`) và Response DTO (`handler/dto.go`)?
- Trong Rails, `Grape::Entity` hoặc `ActiveModel::Serializer` tách tầng DB khỏi JSON.
- Trong Go, cấu hình `emit_json_tags: false` trong `sqlc.yaml` là một **chiêu phòng thủ kinh điển của Senior Go**:
  - Đảm bảo 100% API contract cho `web/` không bị vỡ khi bạn đổi tên cột DB hay chuẩn hóa schema (ví dụ: `reviews` ở DB mới nhưng JSON vẫn trả đúng field names mà `web/` đang đọc).
  - Ngăn tai nạn rò rỉ dữ liệu nhạy cảm (`oauth_token`, `password_hash`, `deleted_at`) ra response.

#### 3. Generics trong Go (`httpkit.Response[T]`)
Từ Go 1.18+, Generics giúp bạn thay thế các Hash `{ status:, code:, data:, message: }` không kiểm tra kiểu của Ruby bằng envelope type-safe:
```go
func OK[T any](c *gin.Context, data T, message string) {
    c.JSON(http.StatusOK, Response[T]{Status: true, Code: http.StatusOK, Data: data, Message: message})
}
```

---

### Trụ cột 3: Từ ActiveRecord sang SQL-First (`pgx/v5` + `sqlc` + `goose`)

Đây là **bước nhảy tư duy lớn nhất** cho Senior Rails Engineer!

#### 1. Vì sao Production Go chọn `sqlc` + `pgx/v5` thay vì ORM (như GORM)?
- **ActiveRecord/GORM che giấu SQL:** Dev dễ viết `book.reviews.each { |r| r.user.name }` gây N+1, hoặc `after_save` bắn thêm 3 câu query ẩn mà không ai biết.
- **`sqlc` đảo ngược cuộc chơi:** Bạn viết **SQL PostgreSQL thật** (tận dụng tối đa CTE, Window Function, `ON CONFLICT`, `RETURNING`, `tsvector`, `pg_trgm`), rồi `sqlc` parse file migration + file `.sql` để **sinh code Go chuẩn kiểu ngay lúc build**.
  - Gõ sai tên cột hoặc sai kiểu tham số trong SQL → **`sqlc generate` báo lỗi ngay lập tức**, trước cả khi chạy test!
  - Hiệu năng sát bare-metal vì chạy trực tiếp trên driver `pgx/v5` (binary protocol của Postgres, không reflection).

#### 2. Multi-Package `sqlc` & Chuẩn hóa Schema
- Thay vì `app/models/` dùng chung toàn app như Rails, mỗi module chỉ generate `store/gen` từ `store/queries/*.sql` của riêng mình.
- **Loại bỏ STI & Polymorphic của Rails:**
  - ActiveRecord thích STI (`posts.type = 'ProductReview'`) và Polymorphic (`votable_type`, `votable_id`) vì Ruby dynamic.
  - Với Go + SQL chuẩn hóa, STI tạo ra hàng chục cột nullable khó kiểm soát kiểu; Polymorphic phá vỡ Foreign Key & index selectivity.
  - Do đó `golang-architecture.md` tách sạch: `oauth_accounts`, `books` + `user_books`, `reviews`, `comments` (gắn thẳng `review_id`), `votes` (check constraint enum `target_type`), còn tầng `handler/dto.go` làm adapter giữ nguyên API contract cũ (`commentable_type`/`votable_type`) cho `web/`.

#### 3. Giải bài toán N+1 xuyên Module (Thay `.includes(:user)` của ActiveRecord)
Trong Rails: `reviews.includes(:user)` tự sinh 2 query (`SELECT * FROM reviews...` và `SELECT * FROM users WHERE id IN (...)`) rồi ghép lại trong RAM.

Trong Go Modular Monolith (cấm SQL JOIN chéo module), bạn làm **chính xác cơ chế 2-query đó nhưng tường minh 100%**:
1. Module `reviews` chạy query lấy 20 reviews (1 SQL).
2. Gom `userIDs := uniqueUserIDs(reviews)` (slice `[]int64`).
3. Gọi `usersMap, err := s.userReader.GetByIDs(ctx, userIDs)` → module `auth` chạy đúng **1 SQL** `WHERE id = ANY($1::bigint[])` và trả `map[int64]contracts.UserSummary`.
4. Map kết quả vào response trong RAM (`O(N)`).
→ **Tổng cộng đúng 2 query**, zero N+1, zero cross-module table join!

#### 4. Explicit Transaction (`TxManager` + `q.WithTx(tx)`)
Trong Rails, `ActiveRecord::Base.transaction { ... }` giấu transaction trong thread-local connection — bất kỳ model nào gọi bên trong block đều tự ăn transaction đó.

Trong Go, `pgx.Tx` phải được truyền tường minh qua `qtx := s.queries.WithTx(tx)`:
- Nếu bạn quên dùng `qtx` mà gọi nhầm `s.queries.CreateReview(...)`, query đó sẽ chạy **ngoài transaction** trên một connection khác trong pool!
- Mẫu `TxManager.WithTx(ctx, func(ctx context.Context, tx pgx.Tx) error { ... })` trong `golang-architecture.md` đóng gói toàn bộ `Begin / defer Rollback / panic recovery / Commit` tại 1 chỗ duy nhất để tránh quên rollback hoặc rò rỉ connection.

---

### Trụ cột 4: Từ Sidekiq/SolidQueue sang River Transactional Jobs & Dual Binary

#### 1. Căn bệnh "Dual-Write Race Condition" của Sidekiq + Postgres
Trong Rails + Sidekiq (Redis):
- Nếu enqueue Sidekiq **bên trong** `ActiveRecord::Base.transaction`: Worker có thể nhặt job từ Redis và query Postgres **trước khi transaction kịp commit** → lỗi `RecordNotFound` ngẫu nhiên!
- Nếu enqueue **sau** `after_commit`: DB đã commit nhưng Redis mất kết nối hoặc pod crash giữa chừng → **mất job vĩnh viễn** (dữ liệu bị lệch mãi mãi, ví dụ rating sách không bao giờ được tính lại).

#### 2. River + `pgx/v5` giải quyết triệt để bằng Transactional Enqueueing
Vì River dùng chung PostgreSQL và cùng `pgx.Tx`:
```go
err := s.txMgr.WithTx(ctx, func(ctx context.Context, tx pgx.Tx) error {
    qtx := s.queries.WithTx(tx)
    review, err := qtx.CreateReview(ctx, params)
    if err != nil { return err }

    // Ghi bảng reviews VÀ ghi bảng river_job trong CÙNG 1 transaction!
    _, err = s.river.InsertTx(ctx, tx, contracts.ReviewRatingChangedArgs{BookID: review.BookID}, &river.InsertOpts{
        Queue:      contracts.QueueRating,
        UniqueOpts: river.UniqueOpts{ByArgs: true, ByPeriod: 5 * time.Second},
    })
    return err
})
```
- **ACID tuyệt đối:** Commit cả hai hoặc Rollback cả hai. Worker không bao giờ thấy dữ liệu chưa commit.
- **`UniqueOpts`:** Nếu 50 người cùng đánh giá 1 cuốn sách hot trong 5 giây, River tự gộp lại — không spam 50 job recalculate thừa.
- **Idempotency (bắt buộc cho Senior):** Mọi job queue đều có delivery **at-least-once** (job có thể chạy ≥ 2 lần nếu worker crash ngay trước khi ack). Luôn thiết kế worker **tính lại từ nguồn sự thật** (`AVG(vote_star), COUNT(*)`) thay vì cộng dồn (`rating_count = rating_count + 1`).

#### 3. Vì sao tách Dual Binary (`cmd/api` & `cmd/worker`)?
- **`cmd/api` (Insert-Only Mode):** Không nạp worker logic, không polling queue, bộ nhớ nhẹ, tối ưu latency HTTP và scale ngang độc lập theo traffic người dùng.
- **`cmd/worker` (Full Worker Mode):** Chịu trách nhiệm tiêu thụ queue (`rating`, `search_index`, `default`), có budget `pgxpool` và graceful shutdown timeout (30s) tách biệt để hoàn tất job đang chạy dở mà không ảnh hưởng API.

#### 4. Read Projection cho Module `search`
Thay vì `pg_search` JOIN trực tiếp vào bảng `shoppe_products` & `collections` (vi phạm ranh giới module), `search` sở hữu bảng riêng `search_documents` (`tsvector` + `pg_trgm` + `unaccent`), được đồng bộ bất đồng bộ qua River jobs mỗi khi `books` hoặc `collections` thay đổi. Kiến trúc này chính là phiên bản gọn nhẹ, chuẩn production của **CQRS Read Model** ngay trong PostgreSQL.

---

### Trụ cột 5: Production Hardening & Ops trong Go

Trong Rails, Puma/Rack/Rails lo sẵn rất nhiều thứ mặc định. Trong Go, standard library (`net/http`) cực mạnh nhưng **mặc định không set timeout** — đây là kiến thức phân biệt rõ Junior Go với Senior Go 10 năm kinh nghiệm:

1. **HTTP Server Timeouts:** `http.ListenAndServe(":8080", r)` mặc định có timeout = vô cực (rất dễ chết bởi Slowloris attack hoặc client treo). Production bắt buộc tự khởi tạo `&http.Server{ReadHeaderTimeout: 5s, ReadTimeout: 15s, WriteTimeout: 30s, IdleTimeout: 60s}`.
2. **Fail-Fast Config (`caarlos0/env`):** Parse toàn bộ biến môi trường vào 1 struct `Config` ngay dòng đầu `main()`. Thiếu `DATABASE_URL` hoặc `JWT_SECRET` → app dừng ngay lúc khởi động với thông báo rõ ràng, thay vì chạy được 2 tiếng rồi mới nổ `KeyError` giữa đêm trên production.
3. **`log/slog` Structured Logging:** Go 1.21+ tích hợp sẵn logger chuẩn có hiệu năng cao (`JSONHandler` cho prod/Datadog/Loki, `TextHandler` cho local). Luôn dùng `slog.InfoContext(ctx, ...)` để tự động mang `request_id` / `job_id`.
4. **Connection Pool Budget (`pgxpool`):** Đặt rõ `MaxConns`, `MinConns`, `MaxConnLifetime`, `MaxConnIdleTime`. Nhớ tính tổng connections trên toàn cluster: `(số pod API × API MaxConns) + (số pod Worker × Worker MaxConns) < 70% max_connections` của Postgres.
5. **Graceful Shutdown (`signal.NotifyContext`):** Khi Kubernetes/Docker gửi `SIGTERM` lúc deploy bản mới:
   - `cmd/api` ngừng nhận request mới, đợi các request đang xử lý xong tối đa 15s (`srv.Shutdown`), rồi mới `pool.Close()`.
   - `cmd/worker` gọi `riverClient.Stop` (đợi tối đa 30s cho in-flight jobs hoàn tất), rồi mới `pool.Close()`.
6. **Health Probes tách biệt:** `/up` (Liveness — process còn sống không, **không** ping DB để tránh K8s restart cả cụm khi DB chập chờn) vs `/readyz` (Readiness — ping DB thành công mới nhận traffic).

---

### Trụ cột 6: Testing Pyramid (`testing` + `testify` + `mockery` + `rivertest`) & `depguard`

| RSpec (Rails) | Go Stack (`ob_v2`) | Sự khác biệt tư duy |
|---|---|---|
| `describe` / `context` / `it` | **Table-Driven Tests** (`tests := []struct{ name string; ... }{}` + `t.Run(tc.name, ...)`) | Dễ đọc, ít lặp code, chạy song song được với `t.Parallel()`. |
| `allow(Book).to receive(:find)` (Monkey-patch) | **Interface Mocking** (`sqlc` `emit_interface: true` + `mockery`) | Go không monkey-patch được class/method; mọi dependency muốn mock đều phải đi qua Interface. Nhờ vậy thiết kế code tự nhiên sạch và lỏng lẻo (loosely coupled) hơn! |
| `expect(x).to eq(y)` | `require.NoError(t, err)` (dừng ngay nếu fail) & `assert.Equal(t, want, got)` | Phân biệt rõ `require` (tiền điều kiện, fail là dừng test tránh nil pointer panic ở dòng sau) và `assert`. |
| `FactoryBot` + `DatabaseCleaner` | Builder helper functions + Build tag `//go:build integration` + Tx rollback / Truncate | Tách tuyệt đối Unit Test (chạy < 1 giây, không cần DB) khỏi Integration Test (chạy trên Postgres thật, test cả SQL lẫn `rivertest.RequireInserted`). |
| RuboCop | `golangci-lint` + `depguard` + `go test -race` + `govulncheck` | Không chỉ check style mà còn **bắt data race lúc runtime (`-race`)** và **chặn vi phạm kiến trúc Modular Monolith (`depguard`)** ngay trong CI. |

---

## Phần 3: Top 10 "Thói quen Rails" gây bẫy khi viết Go

1. **Trả về `nil` slice ra JSON:** Trong Ruby `[]` luôn là `[]`. Trong Go `var items []BookDTO` marshal ra `null` làm crash `items.map(...)` ở frontend `web/`. **Cách tránh:** Khởi tạo `items := make([]BookDTO, 0, len(rows))` và bật `emit_empty_slices: true` trong `sqlc.yaml`.
2. **Dùng `context.Background()` bên trong Service/Handler:** Làm đứt toàn bộ cancel signal khi client đóng trình duyệt và mất `request_id` trong log. **Cách tránh:** Luôn truyền `c.Request.Context()` từ Gin xuống tận `sqlc` và `River`.
3. **Quên dùng `q.WithTx(tx)` trong `WithTx`:** Gọi nhầm `s.queries.Insert(...)` thay vì `qtx.Insert(...)` khiến lệnh SQL chạy ngoài transaction. **Cách tránh:** Đặt biến `qtx := s.queries.WithTx(tx)` ngay dòng đầu callback và chỉ dùng `qtx` bên trong.
4. **Dùng `panic` để trả lỗi `404`/`401` (như `raise` trong Ruby):** Phá vỡ luồng Go, tốn chi phí stack unwind, khó kiểm soát. **Cách tránh:** Trả `apperr.NotFound(...)` / `apperr.Unauthorized(...)` và để `httpkit.Error(c, err)` xử lý tập trung.
5. **Bỏ quên `rows.Close()` hoặc `resp.Body.Close()`:** Gây rò rỉ connection/socket cực nhanh trên production. **Cách tránh:** Luôn `defer resp.Body.Close()` ngay sau khi kiểm tra `err == nil`, và bật linter `bodyclose` + `sqlclosecheck`.
6. **Chạy goroutine ẩn (`go doSomething()`) trong HTTP handler thay vì River:** Nếu pod bị restart hoặc timeout, task biến mất không dấu vết và có thể gây panic làm sập toàn bộ server (vì `Recovery` middleware của Gin chỉ bắt panic trên goroutine của request!). **Cách tránh:** Mọi tác vụ nền đều đẩy qua `River`.
7. **Thay đổi struct truyền bằng value (Pass-by-Value):** Trong Ruby mọi object đều truyền reference. Trong Go struct mặc định truyền bản copy — sửa field trên value receiver `func (u User) SetName(...)` sẽ không có tác dụng! **Cách tránh:** Hiểu rõ khi nào dùng pointer receiver `*T` vs value receiver `T`.
8. **Dùng `map` không đồng bộ giữa nhiều goroutine:** Gây `fatal error: concurrent map read and map write` — lỗi này **không thể `recover()`**, sập thẳng process! **Cách tránh:** Dùng `sync.RWMutex` hoặc không share mutable map giữa các request; luôn chạy `go test -race ./...`.
9. **Import chéo package giữa các module để "lấy nhanh 1 hàm":** Dẫn tới `import cycle not allowed` và phá vỡ Modular Monolith. **Cách tránh:** Đưa interface vào `internal/contracts/` và wire tại `internal/app/`.
10. **So sánh lỗi bằng chuỗi (`err.Error() == "no rows in result set"`):** Cực kỳ mong manh khi thư viện đổi message. **Cách tránh:** Luôn dùng `errors.Is(err, pgx.ErrNoRows)` và `errors.As(err, &pgErr)` (kiểm tra Postgres error code như `"23505"`).

---

## Phần 4: Lộ trình Tự học Thực chiến 4 Tuần (Gắn với `ob_v2`)

Cách học nhanh nhất cho Senior Engineer là **học đúng thứ cần dùng rồi code ngay vào repo đích `/Users/nhan/learning/ob_v2/api`** theo đúng thứ tự trong Mục 10 của `golang-architecture.md`:

### Tuần 1 — Nền tảng Go Idioms & Dựng Foundation (Giai đoạn 0)
- **Kiến thức cần nắm:**
  - Go modules (`go.mod`), `internal/` visibility, Structs, Pointers vs Values, Slices/Maps, Interfaces (implicit satisfaction).
  - Error wrapping (`%w`, `errors.Is`, `errors.As`), Generics cơ bản, `context.Context` (`WithTimeout`, `WithValue`, `signal.NotifyContext`).
  - `caarlos0/env`, `log/slog`, `net/http` server timeouts & Graceful Shutdown.
- **Thực hành trên `ob_v2/api`:**
  - Khởi tạo repo với `cmd/api` và `cmd/worker`, `Makefile`, `.air.toml`, `.golangci.yml` (cấu hình `depguard`).
  - Code trọn bộ `internal/config`, `internal/platform/{apperr, db, httpkit, logger, middleware, queue, sanitizer}`.
  - Hoàn thành `GET /up`, `GET /readyz`, unit test cho `httpkit` & `middleware` với `go test -race ./...`.
- **Tiêu chí hoàn thành:** Hiểu rõ từng dòng trong `TxManager`, `httpkit.Error`, và chạy được `make lint && make test` xanh 100%.

### Tuần 2 — SQL-First (`pgx/v5` + `sqlc` + `goose`) & Gin API (Giai đoạn 1 & 2)
- **Kiến thức cần nắm:**
  - `goose` migrations (Up/Down), `sqlc` annotations (`:one`, `:many`, `:exec`, `sqlc.arg`, `ANY($1::bigint[])`), `pgtype` / pointer null handling.
  - Gin routing, `ShouldBindJSON`/`ShouldBindQuery`, `go-playground/validator`, explicit DTO mapping, `swaggo/swag` annotations.
  - Table-driven tests + `mockery` trên `sqlc.Querier`.
- **Thực hành trên `ob_v2/api`:**
  - Migrate hoàn chỉnh module **`auth`** (`users`, `oauth_accounts`, JWT + OAuth verifier, `contracts.UserReader`).
  - Migrate hoàn chỉnh module **`books`** (`books`, `book_attachments`, `user_books`, `contracts.BookReader`).
  - Chạy song song API Go với frontend `web/` cho luồng Login & xem danh sách/chi tiết sách để kiểm chứng 100% contract parity.
- **Tiêu chí hoàn thành:** Viết thành thạo query `sqlc` không cần ORM, tách sạch `store/gen` khỏi `handler/dto.go`.

### Tuần 3 — Modular Monolith Boundaries, Anti-N+1 & River Async (Giai đoạn 3 & 4)
- **Kiến thức cần nắm:**
  - Cross-module Sync batching (`GetByIDs` + map hydration chống N+1).
  - `riverqueue/river`: `InsertTx`, `UniqueOpts`, `WorkerDefaults`, `JobCancel`, Queue priority, Dual-Binary wiring (`Insert-Only` vs `Full Worker`).
  - Integration testing với `//go:build integration` và `rivertest.RequireInserted`.
- **Thực hành trên `ob_v2/api`:**
  - Migrate module **`collections`** (`collections`, `collection_books`).
  - Migrate module **`reviews`** (`reviews`, `comments`, `votes`, xử lý mapping legacy `commentable_type`/`votable_type` ở `handler/dto.go`).
  - Nối luồng **Transactional Enqueueing**: tạo/sửa/xóa review → `ReviewRatingChangedArgs` → `books/worker` tính lại rating; vote `collection_book` → `CollectionBookVoteChangedArgs` → `collections/worker`.
- **Tiêu chí hoàn thành:** Thử cố tình import `modules/books` trong `modules/reviews` và thấy `golangci-lint` (`depguard`) báo đỏ ngay; test rollback transaction xác minh River job không bị sinh ra.

### Tuần 4 — Search Projection, Production Hardening & Performance Benchmark (Giai đoạn 5 & 6)
- **Kiến thức cần nắm:**
  - PostgreSQL Full-Text Search nâng cao (`tsvector`, `unaccent`, `pg_trgm`, GIN index) + Async Read Projection pattern.
  - Profiling & Benchmarking trong Go (`go test -bench`, `pprof`), multi-stage `Dockerfile`, `govulncheck`.
- **Thực hành trên `ob_v2/api`:**
  - Xây module **`search`** (`search_documents` + `search/worker` đồng bộ từ `books` & `collections`).
  - Viết integration test E2E và đo so sánh latency (p95/p99) & RAM usage giữa `api_rails` và `api` (Go) trên cùng bộ dữ liệu mẫu.
  - Lên kịch bản data migration tool (Go CLI dùng `pgx.CopyFrom` tốc độ cao) chuyển dữ liệu từ schema cũ sang schema chuẩn hóa mới.

---

## Phần 5: Tài liệu & Nguồn học Chọn lọc cho Senior

Không cần cày các khóa học cơ bản dài dòng — chỉ cần bám đúng danh sách tinh gọn sau:

1. **Nền tảng Idiomatic Go (đọc nhanh trong 3–5 ngày):**
   - *Effective Go* (go.dev/doc/effective_go) — kinh điển về triết lý đặt tên, error, interface, concurrency.
   - *Go Code Review Comments* (go.dev/wiki/CodeReviewComments) — checklist viết code chuẩn như Go team tại Google.
   - *100 Go Mistakes and How to Avoid Them* (Teiva Harsanyi) — cuốn sách đáng đọc nhất cho Senior từ ngôn ngữ khác chuyển sang Go (tránh đúng 10 cái bẫy ở Phần 3).
2. **Kiến trúc Backend & Modular Monolith trong Go:**
   - *Let's Go Further* (Alex Edwards) — chuẩn mực thực chiến về production REST API, JSON envelope, timeouts, graceful shutdown, structured logging, migration, testing trong Go.
   - *Three Dots Labs — Wild Workouts / Go Modular Monolith* (threedots.tech) — case study thực tế về Refactoring, CQRS nhẹ và Modular Monolith trong Go.
3. **Tài liệu chính thức của đúng Stack `ob_v2`:**
   - `pgx/v5` & `pgxpool` docs (github.com/jackc/pgx)
   - `sqlc` docs (docs.sqlc.dev) — đặc biệt mục *PostgreSQL*, *Configuration*, và *Transactions*.
   - `River` docs (riverqueue.com/docs) — đặc biệt mục *Transactional Enqueueing*, *Unique Jobs*, *Insert-Only Client*, và *Testing (`rivertest`)*.
   - `log/slog` guide (go.dev/blog/slog).

---

> **Gợi ý cách dùng song song 2 tài liệu:**
> - Khi **học & hiểu "tại sao"** → đọc [rails-to-go-learning-guide.md](./rails-to-go-learning-guide.md) (tài liệu này).
> - Khi **thiết kế, code & review PR** (hoặc giao việc cho AI coding agent) → tuân thủ chặt [golang-architecture.md](./golang-architecture.md).
