package handler

import (
	"time"

	"ob_v2/api/internal/modules/comments/service"
	"ob_v2/api/internal/platform/httpkit"
)

type ListCommentsQuery struct {
	CommentableType string `form:"commentable_type" binding:"required"`
	CommentableID   int64  `form:"commentable_id" binding:"required,gt=0"`
	Sort            string `form:"sort" binding:"omitempty,oneof=newest oldest top"`
}

type CreateCommentRequest struct {
	CommentableType string `json:"commentable_type" binding:"required"`
	CommentableID   int64  `json:"commentable_id" binding:"required,gt=0"`
	Comment         string `json:"comment" binding:"required"`
	ParentID        *int64 `json:"parent_id"`
}

type UpdateCommentRequest struct {
	Comment string `json:"comment" binding:"required"`
}

type CommentUserDTO struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Slug      string `json:"slug"`
	AvatarURL string `json:"avatar_url"`
}

type CommentDTO struct {
	ID              int64           `json:"id"`
	Comment         string          `json:"comment"`
	CommentableType string          `json:"commentable_type"`
	CommentableID   int64           `json:"commentable_id"`
	ParentID        *int64          `json:"parent_id"`
	CachedVotesUp   int32           `json:"cached_votes_up"`
	VotedByMe       bool            `json:"voted_by_me"`
	IsEdited        bool            `json:"is_edited"`
	CreatedAt       time.Time       `json:"created_at"`
	UpdatedAt       time.Time       `json:"updated_at"`
	User            *CommentUserDTO `json:"user"`
}

type CommentThreadDTO struct {
	CommentDTO
	Replies      []CommentDTO `json:"replies"`
	RepliesCount int          `json:"replies_count"`
}

type CommentListResponse struct {
	Items         []CommentThreadDTO     `json:"items"`
	Meta          httpkit.PaginationMeta `json:"meta"`
	TotalComments int64                  `json:"total_comments"`
}

func toCommentDTO(c service.CommentHydrated) CommentDTO {
	var user *CommentUserDTO
	if c.User != nil {
		user = &CommentUserDTO{
			ID:        c.User.ID,
			Name:      c.User.Name,
			Slug:      c.User.Slug,
			AvatarURL: c.User.AvatarURL,
		}
	}
	return CommentDTO{
		ID:              c.Comment.ID,
		Comment:         c.Comment.Comment,
		CommentableType: c.Comment.CommentableType,
		CommentableID:   c.Comment.CommentableID,
		ParentID:        c.Comment.ParentID,
		CachedVotesUp:   c.Comment.CachedVotesUp,
		VotedByMe:       c.VotedByMe,
		IsEdited:        c.IsEdited,
		CreatedAt:       c.Comment.CreatedAt.Time,
		UpdatedAt:       c.Comment.UpdatedAt.Time,
		User:            user,
	}
}

func toCommentThreadDTO(t service.CommentThreadHydrated) CommentThreadDTO {
	replies := make([]CommentDTO, 0, len(t.Replies))
	for _, r := range t.Replies {
		replies = append(replies, toCommentDTO(r))
	}
	return CommentThreadDTO{
		CommentDTO:   toCommentDTO(t.CommentHydrated),
		Replies:      replies,
		RepliesCount: len(replies),
	}
}
