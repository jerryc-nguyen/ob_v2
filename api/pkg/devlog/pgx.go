package devlog

import (
	"context"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type queryCtxKey struct{}

type queryTrace struct {
	start time.Time
	sql   string
	args  []any
}

type PgxTracer struct {
	logger *Logger
}

func (l *Logger) PgxTracer() *PgxTracer {
	return &PgxTracer{logger: l}
}

func (t *PgxTracer) TraceQueryStart(ctx context.Context, _ *pgx.Conn, data pgx.TraceQueryStartData) context.Context {
	return context.WithValue(ctx, queryCtxKey{}, queryTrace{
		start: time.Now(),
		sql:   compactSQL(data.SQL),
		args:  data.Args,
	})
}

func (t *PgxTracer) TraceQueryEnd(ctx context.Context, _ *pgx.Conn, data pgx.TraceQueryEndData) {
	tr, ok := ctx.Value(queryCtxKey{}).(queryTrace)
	if !ok {
		return
	}

	dur := time.Since(tr.start)
	ms := float64(dur.Microseconds()) / 1000.0
	label := fmt.Sprintf("  SQL (%s)", formatMs(ms))

	sqlColor := ansiBlue
	labelColor := ansiCyan
	if data.Err != nil || dur >= t.logger.slowLimit {
		sqlColor = ansiRed
		labelColor = ansiRed
	}

	argsPart := ""
	if len(tr.args) > 0 {
		argsPart = fmt.Sprintf("  args=%v", tr.args)
	}
	errPart := ""
	if data.Err != nil {
		errPart = fmt.Sprintf("  err=%v", data.Err)
	}

	t.logger.printf("%s  %s%s%s\n",
		t.logger.colorize(labelColor, label),
		t.logger.colorize(sqlColor, tr.sql),
		argsPart,
		errPart,
	)
}

func compactSQL(sql string) string {
	return strings.Join(strings.Fields(sql), " ")
}

func formatMs(ms float64) string {
	return fmt.Sprintf("%.1fms", ms)
}

func itoa(n int) string {
	return strconv.Itoa(n)
}
