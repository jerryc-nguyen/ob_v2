package config_test

import (
	"testing"
	"time"

	"github.com/stretchr/testify/require"

	"ob_v2/api/internal/config"
)

func TestLoad_FailsWhenRequiredVarsMissing(t *testing.T) {
	t.Setenv("DATABASE_URL", "")
	t.Setenv("JWT_SECRET", "")
	t.Setenv("GOOGLE_CLIENT_ID", "")

	_, err := config.Load()
	require.Error(t, err)
}

func TestLoad_SucceedsWithDefaults(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:5432/ob_v2_test?sslmode=disable")
	t.Setenv("JWT_SECRET", "test-secret")
	t.Setenv("GOOGLE_CLIENT_ID", "test-google-client-id")

	cfg, err := config.Load()
	require.NoError(t, err)
	require.Equal(t, "development", cfg.AppEnv)
	require.Equal(t, "debug", cfg.LogLevel)
	require.Equal(t, ":8080", cfg.HTTPAddr)
	require.Equal(t, 720*time.Hour, cfg.JWTTTL)
	require.Equal(t, int32(25), cfg.DBMaxConns)
	require.Equal(t, []string{"http://localhost:3000"}, cfg.AllowedOrigins)
}

func TestLoad_LogLevelDefaultsAndOverride(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:5432/ob_v2_test?sslmode=disable")
	t.Setenv("JWT_SECRET", "test-secret")
	t.Setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
	t.Setenv("APP_ENV", "production")
	t.Setenv("LOG_LEVEL", "")

	cfg, err := config.Load()
	require.NoError(t, err)
	require.Equal(t, "info", cfg.LogLevel)

	t.Setenv("LOG_LEVEL", "DEBUG")
	cfg, err = config.Load()
	require.NoError(t, err)
	require.Equal(t, "debug", cfg.LogLevel)
}
