package app

import (
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/riverqueue/river"

	"ob_v2/api/internal/contracts"
	"ob_v2/api/internal/platform/queue"
)

func NewWorkerClient(pool *pgxpool.Pool) (*river.Client[pgx.Tx], error) {
	workers := river.NewWorkers()
	queues := map[string]river.QueueConfig{
		contracts.QueueDefault: {MaxWorkers: 5},
	}
	return queue.NewWorkerClient(pool, workers, queues)
}
