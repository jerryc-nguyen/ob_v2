class ProductReview < Post
  belongs_to :reviewed_book, class_name: "Book", foreign_key: :product_id, optional: true

  validates :product_key, uniqueness: {
    case_sensitive: false,
    scope: %i[user_id confirmed_origin],
    conditions: -> { where(deleted_at: nil) },
    message: "đã được bạn review rồi."
  }, if: -> { confirmed_origin? && product_key.present? }

  scope :original, -> { where(confirmed_origin: true) }
end
