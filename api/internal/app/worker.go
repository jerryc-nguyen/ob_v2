package app

import (
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/riverqueue/river"

	"ob_v2/api/internal/contracts"
	booksgen "ob_v2/api/internal/modules/books/store/gen"
	booksworker "ob_v2/api/internal/modules/books/worker"
	collectionsgen "ob_v2/api/internal/modules/collections/store/gen"
	collectionsworker "ob_v2/api/internal/modules/collections/worker"
	"ob_v2/api/internal/modules/reviews"
	reviewsgen "ob_v2/api/internal/modules/reviews/store/gen"
	"ob_v2/api/internal/platform/queue"
)

func NewWorkerClient(pool *pgxpool.Pool) (*river.Client[pgx.Tx], error) {
	workers := river.NewWorkers()

	reviewsStats := reviews.NewPublicStatsReader(reviewsgen.New(pool))
	river.AddWorker(workers, booksworker.NewRecalculateRatingWorker(booksgen.New(pool), reviewsStats))
	river.AddWorker(workers, collectionsworker.NewSyncBookVotesWorker(collectionsgen.New(pool)))

	queues := map[string]river.QueueConfig{
		contracts.QueueDefault: {MaxWorkers: 5},
		contracts.QueueRating:  {MaxWorkers: 5},
	}
	return queue.NewWorkerClient(pool, workers, queues)
}
