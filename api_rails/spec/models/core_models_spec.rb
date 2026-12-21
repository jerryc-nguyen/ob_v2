require "rails_helper"

RSpec.describe "Core Obook Models", type: :model do
  it "uses STI for Book < Shoppe::Product on shoppe_products" do
    user = User.create!(email: "reader@example.com", oauth_name: "Reader", provider: "google_oauth2", uid: "u1")
    book = Book.create!(name: "Clean Code", author: "Robert C. Martin", owner: user, product_key: "clean-code")
    expect(book.type).to eq("Book")
    expect(Shoppe::Product.table_name).to eq("shoppe_products")
    expect(user.my_books).to include(book)
  end

  it "uses STI for ProductReview < Post and enforces 1 confirmed review per user per product_key" do
    user = User.create!(email: "rev@example.com", oauth_name: "Reviewer", provider: "google_oauth2", uid: "u2")
    book = Book.create!(name: "Dune", author: "Frank Herbert", owner: user, product_key: "dune-key")

    review = ProductReview.create!(user: user, reviewed_book: book, product_key: "dune-key", content: "Great book!", vote_star: 5, confirmed_origin: true)
    expect(review.type).to eq("ProductReview")

    dup = ProductReview.new(user: user, reviewed_book: book, product_key: "dune-key", content: "Another", vote_star: 4, confirmed_origin: true)
    expect(dup).not_to be_valid
  end

  it "supports Collection::DEFAULT_SLUGS and ProductCollection" do
    expect(Collection::DEFAULT_SLUGS.values).to match_array(%w[favorited read reading will-read])
    user = User.create!(email: "col@example.com", oauth_name: "Collector", provider: "google_oauth2", uid: "u3")
    book = Book.create!(name: "Sapiens", author: "Yuval Noah Harari", owner: user, product_key: "sapiens-key")
    col = Collection.create!(name: "Must Read", owner: user, collection_type: :collection)
    pc = ProductCollection.create!(collection: col, product: book)
    expect(col.products).to include(book)
    expect(pc.votes_count).to eq(0)
  end

  it "supports polymorphic Comment, Vote, and ArRating" do
    user = User.create!(email: "vot@example.com", oauth_name: "Voter", provider: "google_oauth2", uid: "u4")
    book = Book.create!(name: "1984", author: "George Orwell", owner: user, product_key: "1984-key")
    review = ProductReview.create!(user: user, reviewed_book: book, product_key: "1984-key", content: "Classic", vote_star: 5, confirmed_origin: true)
    comment = Comment.create!(commentable: review, user: user, comment: "Agree!")
    vote = Vote.create!(votable: review, voter: user, vote_flag: true)
    rating = ArRating.create!(resource: book, total: 1, sum: 5, average: 5.0)

    expect(review.comments).to include(comment)
    expect(review.votes).to include(vote)
    expect(rating.resource).to eq(book)
  end

  it "resolves cover_image_url from Shoppe::Attachment original_url or BookDetail without shoppe_products.images_str" do
    expect(Shoppe::Product.column_names).not_to include("images_str")
    user = User.create!(email: "img@example.com", oauth_name: "Img", provider: "google_oauth2", uid: "u_img")
    BookDetail.create!(product_key: "img-key", name: "Img Book", images_str: ["https://cdn.example/detail.jpg"])
    book = Book.create!(name: "Img Book", owner: user, product_key: "img-key")
    expect(book.cover_image_url).to eq("https://cdn.example/detail.jpg")

    Shoppe::Attachment.create!(attachable: book, file: "fallback.jpg", cached_urls: { "original_url" => "https://cdn.example/attach.jpg" })
    expect(book.reload.cover_image_url).to eq("https://cdn.example/attach.jpg")
  end
end
