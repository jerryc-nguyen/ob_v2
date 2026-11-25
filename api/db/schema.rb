# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_11_25_000001) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "ar_ratings", force: :cascade do |t|
    t.string "resource_type"
    t.bigint "resource_id", null: false
    t.string "type"
    t.integer "total", default: 0
    t.integer "sum", default: 0
    t.decimal "average", default: "0.0"
    t.decimal "estimate", default: "0.0"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["resource_type", "resource_id"], name: "index_ar_ratings_on_resource_type_and_resource_id"
  end

  create_table "book_details", force: :cascade do |t|
    t.bigint "isbn13"
    t.string "name"
    t.string "author"
    t.bigint "slug"
    t.string "searchable_text"
    t.float "rating_average", default: 0.0
    t.string "categories_str", default: [], array: true
    t.string "images_str", default: [], array: true
    t.text "description"
    t.integer "comments_count", default: 0
    t.integer "chats_count", default: 0
    t.integer "rating_count", default: 0
    t.integer "views_count", default: 0
    t.integer "rank_position", default: 0
    t.string "weight"
    t.string "size"
    t.datetime "last_fetched_at"
    t.integer "page_count", default: 0
    t.integer "owners_count", default: 1
    t.string "product_key"
    t.integer "cached_scoped_review_votes_total", default: 0
    t.integer "cached_weighted_review_total", default: 0
    t.float "obook_rating_average", default: 0.0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "collections", force: :cascade do |t|
    t.string "name"
    t.string "banner_url"
    t.string "description"
    t.datetime "start_date"
    t.datetime "end_date"
    t.integer "books_count", default: 0
    t.string "slug"
    t.integer "collection_type", default: 0
    t.integer "owner_id"
    t.string "searchable_text"
    t.boolean "is_default", default: false
    t.string "hash_tags", default: [], array: true
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["slug"], name: "index_collections_on_slug"
  end

  create_table "comments", force: :cascade do |t|
    t.string "title", limit: 50, default: ""
    t.text "comment"
    t.string "commentable_type"
    t.bigint "commentable_id"
    t.bigint "user_id"
    t.integer "parent_id"
    t.integer "lft"
    t.integer "rgt"
    t.text "comment_html"
    t.integer "cached_votes_up", default: 0
    t.integer "admin_id"
    t.boolean "is_generated", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["commentable_type", "commentable_id"], name: "index_comments_on_commentable_type_and_commentable_id"
    t.index ["user_id"], name: "index_comments_on_user_id"
  end

  create_table "oauths", force: :cascade do |t|
    t.string "provider", default: "", null: false
    t.string "uid", default: "", null: false
    t.string "email", default: ""
    t.string "oauth_avatar", default: ""
    t.string "oauth_token", default: ""
    t.string "oauth_name", default: "", null: false
    t.string "oauth_refresh_token"
    t.string "oauth_code"
    t.bigint "user_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "posts", force: :cascade do |t|
    t.text "content", null: false
    t.bigint "user_id"
    t.string "attachment"
    t.integer "comments_count", default: 0
    t.text "content_html"
    t.integer "cached_votes_up", default: 0
    t.integer "vote_star", default: 0
    t.integer "post_type", default: 0
    t.string "title"
    t.string "product_key"
    t.string "searchable_text"
    t.integer "product_id"
    t.jsonb "meta", default: {}
    t.string "type"
    t.integer "admin_review_status", default: 0
    t.string "admin_review_note"
    t.string "origin_source"
    t.boolean "confirmed_origin", default: true
    t.string "images_str"
    t.integer "status", default: 0
    t.datetime "deleted_at"
    t.integer "activity_id"
    t.string "json_content"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["product_key"], name: "index_posts_on_product_key"
    t.index ["user_id"], name: "index_posts_on_user_id"
  end

  create_table "product_collections", force: :cascade do |t|
    t.bigint "product_id"
    t.bigint "collection_id"
    t.integer "product_detail_id"
    t.integer "votes_count", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["collection_id"], name: "index_product_collections_on_collection_id"
    t.index ["product_detail_id"], name: "index_product_collections_on_product_detail_id"
    t.index ["product_id"], name: "index_product_collections_on_product_id"
  end

  create_table "product_details", force: :cascade do |t|
    t.integer "product_type", default: 0
    t.string "product_key"
    t.float "obook_rating_average", default: 0.0
    t.integer "obook_rating_count", default: 0
    t.integer "views_count", default: 0
    t.string "most_used_tags", array: true
    t.integer "owners_count", default: 0
    t.integer "lends_count", default: 0
    t.integer "swaps_count", default: 0
    t.integer "sells_count", default: 0
    t.integer "give_aways_count", default: 0
    t.integer "comments_count", default: 0
    t.boolean "is_preview", default: false
    t.integer "total_votes_count", default: 0
    t.integer "products_count", default: 0
    t.integer "links_count", default: 0
    t.integer "click_count", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["product_key"], name: "index_product_details_on_product_key"
  end

  create_table "shoppe_attachments", force: :cascade do |t|
    t.string "attachable_type"
    t.bigint "attachable_id"
    t.string "token"
    t.string "file", null: false
    t.string "file_name"
    t.integer "file_size"
    t.string "file_type"
    t.string "role"
    t.bigint "uploader_id"
    t.integer "nth", default: 0
    t.string "type"
    t.integer "height", default: 0
    t.integer "width", default: 0
    t.json "cached_urls", default: {}
    t.datetime "cached_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["attachable_type", "attachable_id"], name: "index_shoppe_attachments_on_attachable_type_and_attachable_id"
  end

  create_table "shoppe_products", force: :cascade do |t|
    t.bigint "owner_id"
    t.integer "creator_id"
    t.string "type"
    t.string "name"
    t.string "author"
    t.string "sku"
    t.bigint "isbn13"
    t.string "searchable_text"
    t.float "rating_average", default: 0.0
    t.text "description"
    t.string "url"
    t.string "source"
    t.float "latitude", default: 0.0
    t.float "longitude", default: 0.0
    t.integer "price", default: 0
    t.integer "cost_price", default: 0
    t.integer "quantity", default: 0
    t.boolean "swap", default: false
    t.boolean "sell", default: false
    t.boolean "lend", default: false
    t.boolean "give_away", default: false
    t.integer "chats_count", default: 0
    t.integer "rating_count", default: 0
    t.integer "rank_position", default: 0
    t.datetime "last_fetched_at"
    t.string "slug"
    t.string "product_key"
    t.bigint "product_detail_id"
    t.datetime "published_at"
    t.datetime "deleted_at"
    t.string "images_str", default: [], array: true
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["owner_id"], name: "index_shoppe_products_on_owner_id"
    t.index ["product_detail_id"], name: "index_shoppe_products_on_product_detail_id"
    t.index ["product_key"], name: "index_shoppe_products_on_product_key"
    t.index ["slug"], name: "index_shoppe_products_on_slug"
  end

  create_table "taggings", force: :cascade do |t|
    t.bigint "tag_id"
    t.string "taggable_type"
    t.bigint "taggable_id"
    t.string "tagger_type"
    t.bigint "tagger_id"
    t.string "context", limit: 128
    t.datetime "created_at"
  end

  create_table "tags", force: :cascade do |t|
    t.string "name"
    t.integer "taggings_count", default: 0
    t.string "searchable_text"
    t.index ["name"], name: "index_tags_on_name", unique: true
  end

  create_table "users", force: :cascade do |t|
    t.bigint "manager_id"
    t.string "name", default: ""
    t.string "email", default: ""
    t.string "formatted_address"
    t.string "about"
    t.string "searchable_text"
    t.integer "referral_id"
    t.string "phone"
    t.integer "sign_in_count", default: 0, null: false
    t.datetime "current_sign_in_at"
    t.datetime "last_sign_in_at"
    t.datetime "locked_at"
    t.string "provider", default: "", null: false
    t.string "uid", default: "", null: false
    t.string "oauth_avatar", default: ""
    t.string "oauth_token", default: ""
    t.string "oauth_name", default: "", null: false
    t.datetime "birthday"
    t.integer "gender", default: 1
    t.string "token"
    t.float "latitude", default: 0.0
    t.float "longitude", default: 0.0
    t.integer "role", default: 0
    t.string "city"
    t.string "facebook_url"
    t.integer "available_books_count", default: 0
    t.string "slug"
    t.string "language", default: "vi"
    t.string "hobbies", default: [], array: true
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "votes", force: :cascade do |t|
    t.string "votable_type"
    t.bigint "votable_id"
    t.string "voter_type"
    t.bigint "voter_id"
    t.boolean "vote_flag"
    t.string "vote_scope"
    t.integer "vote_weight"
    t.integer "admin_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["votable_id", "votable_type", "vote_scope"], name: "index_votes_on_votable_id_and_votable_type_and_vote_scope"
    t.index ["votable_type", "votable_id"], name: "index_votes_on_votable_type_and_votable_id"
    t.index ["voter_id", "voter_type", "vote_scope"], name: "index_votes_on_voter_id_and_voter_type_and_vote_scope"
    t.index ["voter_type", "voter_id"], name: "index_votes_on_voter_type_and_voter_id"
  end
end
