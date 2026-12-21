package auth

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"

	"ob_v2/api/internal/contracts"
	"ob_v2/api/internal/modules/auth/store/gen"
	"ob_v2/api/internal/platform/apperr"
)

type PublicUserReader struct {
	queries gen.Querier
}

func NewPublicUserReader(queries gen.Querier) *PublicUserReader {
	return &PublicUserReader{queries: queries}
}

func (r *PublicUserReader) GetByID(ctx context.Context, id int64) (contracts.UserSummary, error) {
	u, err := r.queries.GetUserByID(ctx, id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return contracts.UserSummary{}, apperr.NotFound("Không tìm thấy người dùng", err)
		}
		return contracts.UserSummary{}, err
	}
	return toUserSummary(u), nil
}

func (r *PublicUserReader) GetByIDs(ctx context.Context, ids []int64) (map[int64]contracts.UserSummary, error) {
	if len(ids) == 0 {
		return map[int64]contracts.UserSummary{}, nil
	}

	users, err := r.queries.GetUsersByIDs(ctx, ids)
	if err != nil {
		return nil, err
	}

	out := make(map[int64]contracts.UserSummary, len(users))
	for _, u := range users {
		out[u.ID] = toUserSummary(u)
	}
	return out, nil
}

func (r *PublicUserReader) GetBySlug(ctx context.Context, slug string) (contracts.UserSummary, error) {
	u, err := r.queries.GetUserBySlug(ctx, slug)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return contracts.UserSummary{}, apperr.NotFound("Không tìm thấy người dùng", err)
		}
		return contracts.UserSummary{}, err
	}
	return toUserSummary(u), nil
}

func toUserSummary(u gen.User) contracts.UserSummary {
	return contracts.UserSummary{
		ID:                  u.ID,
		Name:                u.Name,
		Slug:                u.Slug,
		AvatarURL:           u.AvatarUrl,
		Email:               u.Email,
		About:               u.About,
		City:                u.City,
		Role:                u.Role,
		AvailableBooksCount: u.AvailableBooksCount,
		CreatedAt:           u.CreatedAt.Time,
	}
}
