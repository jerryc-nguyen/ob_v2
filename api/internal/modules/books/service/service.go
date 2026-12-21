package service

import (
	"time"

	"github.com/jackc/pgx/v5"

	"ob_v2/api/internal/contracts"
	"ob_v2/api/internal/modules/books/store/gen"
	"ob_v2/api/internal/platform/db"
)

type TxQuerierFn func(tx pgx.Tx) gen.Querier

type BookItem struct {
	ID            int64
	BookID        int64
	Slug          string
	ProductKey    string
	Name          string
	Author        string
	Isbn13        *int64
	Description   string
	CoverImageURL string
	RatingAverage float64
	RatingCount   int32
	OwnerID       int64
	OwnersCount   int32
	CreatedAt     time.Time
}

type Service struct {
	queries       gen.Querier
	withTxQueries TxQuerierFn
	txMgr         db.TxManager
	userReader    contracts.UserReader
}

func New(
	queries gen.Querier,
	withTxQueries TxQuerierFn,
	txMgr db.TxManager,
	userReader contracts.UserReader,
) *Service {
	return &Service{
		queries:       queries,
		withTxQueries: withTxQueries,
		txMgr:         txMgr,
		userReader:    userReader,
	}
}

func bookItemFromCatalog(b gen.Book) BookItem {
	return BookItem{
		ID:            b.ID,
		BookID:        b.ID,
		Slug:          b.Slug,
		ProductKey:    b.ProductKey,
		Name:          b.Name,
		Author:        b.Author,
		Isbn13:        b.Isbn13,
		Description:   b.Description,
		CoverImageURL: b.CoverImageUrl,
		RatingAverage: b.RatingAverage,
		RatingCount:   b.RatingCount,
		OwnersCount:   b.OwnersCount,
		CreatedAt:     b.CreatedAt.Time,
	}
}

func coalesceStr(override *string, fallback string) string {
	if override != nil && *override != "" {
		return *override
	}
	return fallback
}
