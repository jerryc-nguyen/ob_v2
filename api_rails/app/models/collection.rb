class Collection < ApplicationRecord
  include SearchableTextNormalizer

  DEFAULT_SLUGS = {
    favorited: "favorited",
    read: "read",
    reading: "reading",
    will_read: "will-read"
  }.freeze

  has_many :product_collections, dependent: :destroy
  has_many :products, class_name: "Shoppe::Product", through: :product_collections
  belongs_to :owner, class_name: "User", foreign_key: :owner_id, optional: true

  enum :collection_type, { collection: 0, shelf: 1, vote: 2, obook_data: 3 }

  validates :name, presence: true, length: { minimum: 2, maximum: 100 }

  scope :has_books, -> { where("books_count > 0") }
  scope :user_created, -> { where(is_default: false) }

  before_save :assign_slug_and_searchable_text

  def update_books_count!
    update_column(:books_count, product_collections.count)
  end

  private

  def assign_slug_and_searchable_text
    self.slug = "#{name.parameterize}-#{SecureRandom.hex(3)}" if slug.blank? && name.present?
    self.searchable_text = normalize_search_text(name)
  end
end
