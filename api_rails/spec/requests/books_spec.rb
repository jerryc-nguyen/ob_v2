require "rails_helper"

RSpec.describe "Books API", type: :request do
  let(:user) { User.create!(provider: "google_oauth2", uid: "u_book", email: "book@obook.vn", oauth_name: "Book Owner") }
  let(:other_user) { User.create!(provider: "google_oauth2", uid: "u_other", email: "other@obook.vn", oauth_name: "Other") }
  let(:token) { Auth::Services::JwtService.encode(user.id) }
  let(:auth_headers) { { "Authorization" => "Bearer #{token}" } }

  describe "GET /api/v1/books" do
    it "lists unique catalog books with pagination metadata" do
      pd = ProductDetail.create!(product_key: "atomic-habits", owners_count: 2)
      Book.create!(name: "Atomic Habits", author: "James Clear", owner: user, product_key: "atomic-habits", product_detail: pd, rating_count: 60, rating_average: 4.8)
      Book.create!(name: "Atomic Habits", author: "James Clear", owner: other_user, product_key: "atomic-habits", product_detail: pd, rating_count: 60, rating_average: 4.8)

      get "/api/v1/books", params: { filter: "popular" }
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["status"]).to eq(true)
      expect(body.dig("data", "items").size).to eq(1)
      expect(body.dig("data", "items", 0, "name")).to eq("Atomic Habits")
    end
  end

  describe "GET /api/v1/books/:slug" do
    it "returns book detail by slug and 404 when missing" do
      pd = ProductDetail.create!(product_key: "pragmatic", owners_count: 1, obook_rating_average: 4.5, obook_rating_count: 2)
      book = Book.create!(name: "The Pragmatic Programmer", author: "Andy Hunt", owner: user, product_key: "pragmatic", slug: "pragmatic-prog", product_detail: pd)

      get "/api/v1/books/#{book.slug}"
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body.dig("data", "name")).to eq("The Pragmatic Programmer")

      get "/api/v1/books/non-existent-slug"
      expect(response).to have_http_status(:not_found)
    end

    it "cleans crawled HTML tags and entities from book description" do
      book = Book.create!(
        name: "IELTS Listening",
        author: "Collins",
        owner: user,
        product_key: "ielts-clean",
        slug: "ielts-clean",
        description: "<p><strong>Introduction</strong></p><p>First line<br>Second &amp; third</p>"
      )

      get "/api/v1/books/#{book.slug}"
      expect(response).to have_http_status(:ok)
      desc = JSON.parse(response.body).dig("data", "description")
      expect(desc).not_to include("<strong>")
      expect(desc).not_to include("<p>")
      expect(desc).to include("Introduction")
      expect(desc).to include("Second & third")
    end
  end

  describe "Personal Library (/api/v1/my_books & /api/v1/users/:slug/books)" do
    it "adds an existing catalog book by product_key without duplicating ProductDetail and increments owners_count" do
      pd = ProductDetail.create!(product_key: "deep-work", owners_count: 1)
      Book.create!(name: "Deep Work", author: "Cal Newport", owner: other_user, product_key: "deep-work", product_detail: pd)

      expect {
        post "/api/v1/my_books", params: { product_key: "deep-work" }, headers: auth_headers
      }.to change(Book, :count).by(1).and change(ProductDetail, :count).by(0)

      expect(response).to have_http_status(:created)
      expect(pd.reload.owners_count).to eq(2)
    end

    it "creates a brand-new catalog book when product_key is not given" do
      expect {
        post "/api/v1/my_books", params: { name: "Zero to One", author: "Peter Thiel", description: "Startups" }, headers: auth_headers
      }.to change(Book, :count).by(1).and change(ProductDetail, :count).by(1)

      expect(response).to have_http_status(:created)
      body = JSON.parse(response.body)
      expect(body.dig("data", "name")).to eq("Zero to One")
    end

    it "lists user books and enforces ownership on update/delete" do
      book = Book.create!(name: "My Book", author: "Author", owner: user, product_key: "my-book-1")
      get "/api/v1/users/#{user.slug}/books"
      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body).dig("data", "items").size).to eq(1)

      other_headers = { "Authorization" => "Bearer #{Auth::Services::JwtService.encode(other_user.id)}" }
      patch "/api/v1/my_books/#{book.id}", params: { description: "Hacked" }, headers: other_headers
      expect(response).to have_http_status(:forbidden)

      patch "/api/v1/my_books/#{book.id}", params: { description: "Updated notes" }, headers: auth_headers
      expect(response).to have_http_status(:ok)
      expect(book.reload.description).to eq("Updated notes")

      delete "/api/v1/my_books/#{book.id}", headers: auth_headers
      expect(response).to have_http_status(:ok)
      expect(book.reload.deleted_at).not_to be_nil
    end
  end
end
