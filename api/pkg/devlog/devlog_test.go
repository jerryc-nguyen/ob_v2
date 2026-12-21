package devlog_test

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/stretchr/testify/require"

	"ob_v2/api/pkg/devlog"
)

func TestDevLog_GinMiddleware_LogsGetAndPostWithRedactionAndRestoresBody(t *testing.T) {
	gin.SetMode(gin.TestMode)
	var buf bytes.Buffer

	dl, closeFn := devlog.New(devlog.Config{
		Out:        &buf,
		RedactKeys: []string{"token", "password"},
		SkipPaths:  []string{"/up"},
		NoColor:    true,
	})
	defer closeFn()

	r := gin.New()
	r.Use(dl.GinMiddleware())
	r.GET("/up", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.GET("/api/v1/books", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.POST("/api/v1/auth/oauth", func(c *gin.Context) {
		var body struct {
			Provider string `json:"provider"`
			Token    string `json:"token"`
		}
		require.NoError(t, c.ShouldBindJSON(&body))
		require.Equal(t, "secret-tok", body.Token)
		c.Status(http.StatusOK)
	})

	// Skipped path
	r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest(http.MethodGet, "/up", nil))
	require.Empty(t, buf.String())

	// GET with query params
	r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest(http.MethodGet, "/api/v1/books?page=1&filter=recent", nil))
	out := buf.String()
	require.Contains(t, out, `Started GET "/api/v1/books?page=1&filter=recent"`)
	require.Contains(t, out, `"page":"1"`)
	require.Contains(t, out, `Completed 200 OK`)

	buf.Reset()

	// POST with JSON body + secret redaction + body still readable by handler
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/oauth", bytes.NewBufferString(`{"provider":"google","token":"secret-tok"}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	require.Equal(t, http.StatusOK, w.Code)

	out = buf.String()
	require.Contains(t, out, `Started POST "/api/v1/auth/oauth"`)
	require.Contains(t, out, `[FILTERED]`)
	require.NotContains(t, out, `secret-tok`)
	require.Contains(t, out, `Completed 200 OK`)
}

func TestDevLog_PgxTracer_LogsSQLAndDuration(t *testing.T) {
	var buf bytes.Buffer
	dl, closeFn := devlog.New(devlog.Config{
		Out:            &buf,
		SlowQueryLimit: 50 * time.Millisecond,
		NoColor:        true,
	})
	defer closeFn()

	tracer := dl.PgxTracer()
	ctx := tracer.TraceQueryStart(context.Background(), nil, pgx.TraceQueryStartData{
		SQL:  "SELECT * FROM books WHERE id = $1",
		Args: []any{42},
	})
	tracer.TraceQueryEnd(ctx, nil, pgx.TraceQueryEndData{})
	tracer.TraceQueryEnd(
		tracer.TraceQueryStart(context.Background(), nil, pgx.TraceQueryStartData{SQL: "SELECT bad"}),
		nil,
		pgx.TraceQueryEndData{Err: errors.New("syntax error")},
	)
	out := buf.String()
	require.Contains(t, out, "SQL (")
	require.Contains(t, out, "SELECT * FROM books WHERE id = $1")
	require.Contains(t, out, "42")
	require.Contains(t, out, "syntax error")
}

func TestDevLog_WritesToLogFile(t *testing.T) {
	tmpFile := filepath.Join(t.TempDir(), "log", "development.log")
	var buf bytes.Buffer
	dl, closeFn := devlog.New(devlog.Config{
		Out:         &buf,
		LogFilePath: tmpFile,
		NoColor:     true,
	})

	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(dl.GinMiddleware())
	r.GET("/ping", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest(http.MethodGet, "/ping", nil))
	require.NoError(t, closeFn())

	data, err := os.ReadFile(tmpFile)
	require.NoError(t, err)
	require.Contains(t, string(data), `Started GET "/ping"`)
}
