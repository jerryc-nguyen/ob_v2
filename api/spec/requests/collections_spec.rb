require "rails_helper"

RSpec.describe "Collections API", type: :request do
  let(:user) { User.create!(provider: "google_oauth2", uid: "u_col", email: "col@obook.vn", oauth_name: "Collector") }
  let(:auth_headers) { { "Authorization" => "Bearer #{Auth::Services::JwtService.encode(user.id)}" } }
  let!(:book) { Book.create!(name: "Sapiens", author: "Yuval Noah Harari", owner: user, product_key: "sapiens") }

  it "creates a collection, toggles a book in/out, and views collection detail" do
    post "/api/v1/collections", params: { name: "Best History", description: "Top picks" }, headers: auth_headers
    expect(response).to have_http_status(:created)
    col_slug = JSON.parse(response.body).dig("data", "slug")

    post "/api/v1/collections/#{col_slug}/toggle_book", params: { book_id: book.id }, headers: auth_headers
    expect(response).to have_http_status(:ok)
    expect(JSON.parse(response.body).dig("data", "added")).to eq(true)

    get "/api/v1/collections/#{col_slug}"
    expect(response).to have_http_status(:ok)
    detail = JSON.parse(response.body).fetch("data")
    expect(detail["books_count"]).to eq(1)
    expect(detail["items"].size).to eq(1)

    post "/api/v1/collections/#{col_slug}/toggle_book", params: { book_id: book.id }, headers: auth_headers
    expect(JSON.parse(response.body).dig("data", "added")).to eq(false)
    expect(Collection.find_by!(slug: col_slug).books_count).to eq(0)
  end

  it "lists collections for a user" do
    user.ensure_default_shelves!
    get "/api/v1/collections", params: { user_slug: user.slug }
    expect(response).to have_http_status(:ok)
    expect(JSON.parse(response.body).dig("data", "items").size).to eq(4)
  end

  it "resolves shared default shelf slug by user_slug" do
    user1 = User.create!(provider: "google_oauth2", uid: "u_sh1", email: "sh1@obook.vn", oauth_name: "Shelf 1")
    user2 = User.create!(provider: "google_oauth2", uid: "u_sh2", email: "sh2@obook.vn", oauth_name: "Shelf 2")
    user1.collections.create!(name: "Read", slug: "read", is_default: true, collection_type: :shelf)
    col2 = user2.collections.create!(name: "Read", slug: "read", is_default: true, collection_type: :shelf)
    col2.product_collections.create!(product: book)
    col2.update_books_count!

    get "/api/v1/collections/read", params: { user_slug: user2.slug }
    expect(response).to have_http_status(:ok)
    data = JSON.parse(response.body).fetch("data")
    expect(data["id"]).to eq(col2.id)
    expect(data["items"].size).to eq(1)
  end
end
