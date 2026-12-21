module Shoppe
  class Product < ApplicationRecord
    self.table_name = "shoppe_products"
    include SearchableTextNormalizer

    belongs_to :owner, class_name: "User", optional: true
    belongs_to :product_detail, optional: true
    has_many :product_collections, foreign_key: :product_id, dependent: :destroy
    has_many :collections, through: :product_collections
    has_many :attachments, as: :attachable, class_name: "Shoppe::Attachment", dependent: :destroy
    has_many :ar_ratings, as: :resource, dependent: :destroy

    scope :available, -> { where(deleted_at: nil) }

    before_save :assign_slug_and_searchable_text

    def cover_image_url
      attachments.order(:nth).first&.file_url.presence || book_detail&.images_str&.first
    end

    private

    def assign_slug_and_searchable_text
      if slug.blank? && name.present?
        self.slug = "#{name.parameterize}-#{SecureRandom.hex(3)}"
      end
      self.searchable_text = normalize_search_text("#{name} #{author}")
    end
  end
end
