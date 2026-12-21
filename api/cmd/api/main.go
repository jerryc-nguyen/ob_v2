package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"ob_v2/api/internal/app"
	"ob_v2/api/internal/config"
	"ob_v2/api/internal/platform/db"
	"ob_v2/api/internal/platform/logger"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	appLog := logger.New(cfg.AppEnv)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := db.NewPool(ctx, cfg)
	if err != nil {
		appLog.Error("connect database", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	router, err := app.NewRouter(cfg, pool, appLog)
	if err != nil {
		appLog.Error("init router", "error", err)
		os.Exit(1)
	}

	srv := app.NewHTTPServer(cfg.HTTPAddr, router)
	go func() {
		appLog.Info("starting api server", "addr", cfg.HTTPAddr, "env", cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			appLog.Error("api server error", "error", err)
			stop()
		}
	}()

	<-ctx.Done()
	appLog.Info("shutting down api server")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		appLog.Error("api server shutdown", "error", err)
	}
}
