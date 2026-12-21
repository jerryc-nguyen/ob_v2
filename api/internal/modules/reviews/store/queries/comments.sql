-- name: ListCommentsByReviewIDs :many
SELECT * FROM comments
WHERE review_id = ANY($1::bigint[])
ORDER BY created_at ASC, id ASC;

-- name: GetCommentByID :one
SELECT * FROM comments WHERE id = $1 LIMIT 1;

-- name: CreateComment :one
INSERT INTO comments (
    review_id,
    user_id,
    parent_id,
    comment
) VALUES (
    $1, $2, $3, $4
)
RETURNING *;

-- name: DeleteCommentByID :exec
DELETE FROM comments WHERE id = $1;

-- name: UpdateCommentCachedVotesUp :exec
UPDATE comments
SET cached_votes_up = $2,
    updated_at = now()
WHERE id = $1;
