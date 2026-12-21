class Book < Shoppe::Product
  belongs_to :book_detail, primary_key: :product_key, foreign_key: :product_key, optional: true
  has_many :product_reviews, class_name: "ProductReview", foreign_key: :product_id, dependent: :destroy

  scope :uniq_item, -> {
    sql = <<~SQL.squish
      JOIN (
        SELECT shoppe_products.product_key, MAX(shoppe_products.id) AS product_id
        FROM shoppe_products
        WHERE shoppe_products.deleted_at IS NULL AND shoppe_products.product_key IS NOT NULL
        GROUP BY shoppe_products.product_key
      ) AS uniq_product ON shoppe_products.id = uniq_product.product_id
    SQL
    joins(sql)
  }

  scope :trending, -> { uniq_item.where("shoppe_products.rating_count > 10 AND shoppe_products.rating_average >= 4.0") }
  scope :popular, -> { uniq_item.where("shoppe_products.rating_count > 50").order(rating_count: :desc) }
  scope :recent, -> { available.uniq_item.order(created_at: :desc) }
end
