require "rails_helper"

RSpec.describe "Search API", type: :request do
  let(:user) { User.create!(provider: "google_oauth2", uid: "u_src", email: "src@obook.vn", oauth_name: "Searcher") }
  let!(:book) { Book.create!(name: "Nhà Giả Kim", author: "Paulo Coelho", owner: user, product_key: "nha-gia-kim") }
  let!(:col) { Collection.create!(name: "Sách Hay", owner: user, collection_type: :collection) }

  it "searches books by unaccented keyword and handles blank or special characters safely" do
    get "/api/v1/search/books", params: { q: "gia kim" }
    expect(response).to have_http_status(:ok)
    items = JSON.parse(response.body).dig("data", "items")
    expect(items.size).to eq(1)
    expect(items.first["name"]).to eq("Nhà Giả Kim")

    get "/api/v1/search/books", params: { q: "" }
    expect(response).to have_http_status(:ok)
    expect(JSON.parse(response.body).dig("data", "items")).to eq([])

    get "/api/v1/search/books", params: { q: "%_'\"\\" }
    expect(response).to have_http_status(:ok)
    expect(JSON.parse(response.body).dig("data", "items")).to eq([])
  end

  it "returns autocomplete suggestions for books and collections" do
    get "/api/v1/search/autocomplete", params: { q: "gia" }
    expect(response).to have_http_status(:ok)
    expect(JSON.parse(response.body).dig("data", "books").size).to eq(1)
  end
end
