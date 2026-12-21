package service

import (
	"github.com/jackc/pgx/v5"

	"ob_v2/api/internal/contracts"
	"ob_v2/api/internal/modules/collections/store/gen"
	"ob_v2/api/internal/platform/db"
)

type TxQuerierFn func(tx pgx.Tx) gen.Querier

type CollectionWithOwner struct {
	Collection gen.Collection
	Owner      *contracts.UserSummary
}

type Service struct {
	queries       gen.Querier
	withTxQueries TxQuerierFn
	txMgr         db.TxManager
	userReader    contracts.UserReader
	bookReader    contracts.BookReader
}

func New(
	queries gen.Querier,
	withTxQueries TxQuerierFn,
	txMgr db.TxManager,
	userReader contracts.UserReader,
	bookReader contracts.BookReader,
) *Service {
	return &Service{
		queries:       queries,
		withTxQueries: withTxQueries,
		txMgr:         txMgr,
		userReader:    userReader,
		bookReader:    bookReader,
	}
}
