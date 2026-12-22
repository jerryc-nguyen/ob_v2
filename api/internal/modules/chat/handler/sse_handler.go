package handler

import (
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"ob_v2/api/internal/contracts"
	"ob_v2/api/internal/modules/chat/realtime"
)

const sseHeartbeatInterval = 25 * time.Second

type SSEHandler struct {
	hub *realtime.Hub
	log *slog.Logger
}

func NewSSEHandler(hub *realtime.Hub, log *slog.Logger) *SSEHandler {
	return &SSEHandler{hub: hub, log: log}
}

func (h *SSEHandler) Stream(c *gin.Context) {
	actor, _ := contracts.ActorFromContext(c.Request.Context())

	rc := http.NewResponseController(c.Writer)
	_ = rc.SetWriteDeadline(time.Time{})

	c.Writer.Header().Set("Content-Type", "text/event-stream")
	c.Writer.Header().Set("Cache-Control", "no-cache, no-transform")
	c.Writer.Header().Set("Connection", "keep-alive")
	c.Writer.Header().Set("X-Accel-Buffering", "no")
	c.Writer.WriteHeader(http.StatusOK)

	_, _ = fmt.Fprintf(c.Writer, "event: %s\ndata: {\"server_time\":%q}\n\n", realtime.EventReady, time.Now().UTC().Format(time.RFC3339))
	c.Writer.Flush()

	_, ch, unsub := h.hub.Subscribe(actor.UserID)
	defer unsub()

	ticker := time.NewTicker(sseHeartbeatInterval)
	defer ticker.Stop()

	ctxDone := c.Request.Context().Done()
	shutdownCh := h.hub.ShutdownCh()

	for {
		select {
		case <-ctxDone:
			return
		case <-shutdownCh:
			return
		case ev := <-ch:
			if ev.ID != "" {
				_, _ = fmt.Fprintf(c.Writer, "id: %s\n", ev.ID)
			}
			_, _ = fmt.Fprintf(c.Writer, "event: %s\ndata: %s\n\n", ev.Type, string(ev.Data))
			c.Writer.Flush()
		case <-ticker.C:
			_, _ = fmt.Fprint(c.Writer, ": ping\n\n")
			c.Writer.Flush()
		}
	}
}
