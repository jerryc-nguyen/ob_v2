class ProductCollection < ApplicationRecord
  belongs_to :product, class_name: "Shoppe::Product", optional: true
  belongs_to :product_detail, optional: true
  belongs_to :collection
  has_many :votes, as: :votable, dependent: :destroy
end
