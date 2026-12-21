package service

import (
	"context"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"

	"ob_v2/api/internal/contracts"
	"ob_v2/api/internal/modules/reviews/store/gen"
	"ob_v2/api/internal/platform/apperr"
)

type CreateCommentInput struct {
	CommentableType string
	CommentableID   int64
	Comment         string
	ParentID        *int64
}

func (s *Service) CreateComment(ctx context.Context, input CreateCommentInput) (CommentHydrated, error) {
	actor, ok := contracts.ActorFromContext(ctx)
	if !ok {
		return CommentHydrated{}, apperr.Unauthorized("Bạn cần đăng nhập để tiếp tục", nil)
	}

	if input.CommentableType != "Post" && input.CommentableType != "ProductReview" {
		return CommentHydrated{}, apperr.Validation("Loại đối tượng không hợp lệ", nil)
	}

	review, err := s.queries.GetActiveReviewByID(ctx, input.CommentableID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return CommentHydrated{}, apperr.NotFound("Không tìm thấy bài viết", err)
		}
		return CommentHydrated{}, apperr.Internal("Không thể tải bài viết", err)
	}

	text := strings.TrimSpace(input.Comment)
	if text == "" {
		return CommentHydrated{}, apperr.Validation("Nội dung bình luận không được để trống", nil)
	}

	var created gen.Comment
	err = s.txMgr.WithTx(ctx, func(ctx context.Context, tx pgx.Tx) error {
		qtx := s.withTxQueries(tx)
		c, err := qtx.CreateComment(ctx, gen.CreateCommentParams{
			ReviewID: review.ID,
			UserID:   actor.UserID,
			ParentID: input.ParentID,
			Comment:  text,
		})
		if err != nil {
			return err
		}
		created = c
		return qtx.SyncReviewCommentsCount(ctx, review.ID)
	})
	if err != nil {
		return CommentHydrated{}, apperr.Internal("Không thể bình luận", err)
	}

	var uPtr *contracts.UserSummary
	if u, uErr := s.userReader.GetByID(ctx, actor.UserID); uErr == nil {
		uPtr = &u
	}
	return CommentHydrated{Comment: created, User: uPtr}, nil
}

func (s *Service) DeleteComment(ctx context.Context, commentID int64) error {
	actor, ok := contracts.ActorFromContext(ctx)
	if !ok {
		return apperr.Unauthorized("Bạn cần đăng nhập để tiếp tục", nil)
	}

	c, err := s.queries.GetCommentByID(ctx, commentID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return apperr.NotFound("Không tìm thấy bình luận", err)
		}
		return apperr.Internal("Không thể tải bình luận", err)
	}
	if c.UserID != actor.UserID {
		return apperr.Forbidden("Bạn không có quyền xóa bình luận này", nil)
	}

	err = s.txMgr.WithTx(ctx, func(ctx context.Context, tx pgx.Tx) error {
		qtx := s.withTxQueries(tx)
		if err := qtx.DeleteCommentByID(ctx, commentID); err != nil {
			return err
		}
		return qtx.SyncReviewCommentsCount(ctx, c.ReviewID)
	})
	if err != nil {
		return apperr.Internal("Không thể xóa bình luận", err)
	}
	return nil
}
