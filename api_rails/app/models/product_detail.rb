class ProductDetail < ApplicationRecord
  has_many :products, class_name: "Shoppe::Product", dependent: :nullify
  has_many :books, -> { where(type: "Book", deleted_at: nil) }, class_name: "Book", primary_key: :product_key, foreign_key: :product_key
  has_many :product_collections, dependent: :destroy
end
