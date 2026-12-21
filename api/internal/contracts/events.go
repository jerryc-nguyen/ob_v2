package contracts

const (
	QueueDefault     = "default"
	QueueRating      = "rating"
	QueueSearchIndex = "search_index"
)

type ReviewRatingChangedArgs struct {
	BookID int64 `json:"book_id"`
}

func (ReviewRatingChangedArgs) Kind() string { return "review.rating_changed" }

type CollectionBookVoteChangedArgs struct {
	CollectionBookID int64 `json:"collection_book_id"`
	VotesCount       int32 `json:"votes_count"`
}

func (CollectionBookVoteChangedArgs) Kind() string { return "collection_book.vote_changed" }
