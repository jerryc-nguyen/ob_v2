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
end
