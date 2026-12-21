require "rails_helper"

RSpec.describe "Reviews, Feeds, Comments & Votes API", type: :request do
  let(:user) { User.create!(provider: "google_oauth2", uid: "u_rev", email: "rev@obook.vn", oauth_name: "Reviewer") }
  let(:other_user) { User.create!(provider: "google_oauth2", uid: "u_rev2", email: "rev2@obook.vn", oauth_name: "Other Rev") }
  let(:auth_headers) { { "Authorization" => "Bearer #{Auth::Services::JwtService.encode(user.id)}" } }
  let!(:pd) { ProductDetail.create!(product_key: "clean-arch") }
  let!(:book) { Book.create!(name: "Clean Architecture", author: "Uncle Bob", owner: user, product_key: "clean-arch", slug: "clean-arch", product_detail: pd) }

  describe "POST /api/v1/reviews & duplicate prevention" do
    it "creates a review, recalculates book rating, and prevents duplicate confirmed review" do
      post "/api/v1/reviews", params: { book_slug: book.slug, title: "Must read", content: "Solid principles!", vote_star: 5 }, headers: auth_headers
      expect(response).to have_http_status(:created)
      body = JSON.parse(response.body)
      expect(body.dig("data", "vote_star")).to eq(5)
      expect(pd.reload.obook_rating_average).to eq(5.0)
      expect(pd.obook_rating_count).to eq(1)

      post "/api/v1/reviews", params: { book_slug: book.slug, content: "Duplicate!", vote_star: 4 }, headers: auth_headers
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "GET /api/v1/feeds & PATCH/DELETE /api/v1/reviews/:id" do
    it "lists feeds, updates own review, and soft-deletes own review" do
      review = ProductReview.create!(user: user, reviewed_book: book, product_key: book.product_key, content: "Initial review", vote_star: 4, confirmed_origin: true)
      ProductReview.create!(user: other_user, reviewed_book: book, product_key: book.product_key, content: "Popular review", vote_star: 5, cached_votes_up: 10, confirmed_origin: true)

      get "/api/v1/feeds", params: { sort: "most_favorited" }
      expect(response).to have_http_status(:ok)
      items = JSON.parse(response.body).dig("data", "items")
      expect(items.first["content"]).to eq("Popular review")

      patch "/api/v1/reviews/#{review.id}", params: { content: "Edited review", vote_star: 5 }, headers: auth_headers
      expect(response).to have_http_status(:ok)
      expect(review.reload.content).to eq("Edited review")

      delete "/api/v1/reviews/#{review.id}", headers: auth_headers
      expect(response).to have_http_status(:ok)
      expect(review.reload.deleted_at).not_to be_nil
    end
  end

  describe "Comments & Votes toggle" do
    it "creates nested comments and toggles votes idempotently without negative counts" do
      review = ProductReview.create!(user: user, reviewed_book: book, product_key: book.product_key, content: "Great!", vote_star: 5, confirmed_origin: true)

      post "/api/v1/comments", params: { commentable_type: "Post", commentable_id: review.id, comment: "Nice review!" }, headers: auth_headers
      expect(response).to have_http_status(:created)
      parent_id = JSON.parse(response.body).dig("data", "id")

      post "/api/v1/comments", params: { commentable_type: "Post", commentable_id: review.id, comment: "Reply!", parent_id: parent_id }, headers: auth_headers
      expect(response).to have_http_status(:created)
      expect(review.reload.comments_count).to eq(2)

      post "/api/v1/votes/toggle", params: { votable_type: "Post", votable_id: review.id }, headers: auth_headers
      expect(response).to have_http_status(:ok)
      expect(review.reload.cached_votes_up).to eq(1)

      post "/api/v1/votes/toggle", params: { votable_type: "Post", votable_id: review.id }, headers: auth_headers
      expect(response).to have_http_status(:ok)
      expect(review.reload.cached_votes_up).to eq(0)
    end

    it "rejects voting on soft-deleted posts and resolves book reviews by numeric id" do
      deleted_review = ProductReview.create!(user: user, reviewed_book: book, product_key: book.product_key, content: "Gone", vote_star: 4, confirmed_origin: true, deleted_at: Time.current)
      post "/api/v1/votes/toggle", params: { votable_type: "Post", votable_id: deleted_review.id }, headers: auth_headers
      expect(response).to have_http_status(:unprocessable_content)

      get "/api/v1/books/#{book.id}/reviews"
      expect(response).to have_http_status(:ok)
    end
  end
end
