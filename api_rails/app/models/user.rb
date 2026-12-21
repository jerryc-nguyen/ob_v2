class User < ApplicationRecord
  include SearchableTextNormalizer

  enum :gender, { female: 0, male: 1, rather_not_say: 2 }
  enum :role, {
    owner: 0,
    shop_owner: 1,
    shop_manager: 2,
    shop_employee: 3,
    importer: 4,
    admin: 5,
    volunteer: 6,
    commentor_trinhtham: 7,
    commentor_vanhoc: 8,
    commentor_selfhelp: 9,
    commentor_kinhte: 10,
    shopee_owner: 11,
    partner_data: 12,
    obook_data: 13,
    reward_admin: 14,
    reward_super_admin_assigned: 15
  }

  has_many :products, class_name: "Shoppe::Product", foreign_key: :owner_id, dependent: :destroy
  has_many :my_books, -> { where(type: "Book", deleted_at: nil) }, class_name: "Book", foreign_key: :owner_id
  has_many :collections, foreign_key: :owner_id, dependent: :destroy
  has_many :posts, dependent: :destroy
  has_many :product_reviews, -> { where(type: "ProductReview", deleted_at: nil) }, class_name: "ProductReview", foreign_key: :user_id
  has_many :comments, dependent: :destroy
  has_many :votes, as: :voter, dependent: :destroy
  has_many :oauths, dependent: :destroy

  before_save :assign_defaults

  def display_name
    name.presence || oauth_name.presence || email.to_s.split("@").first
  end

  def ensure_default_shelves!
    Collection::DEFAULT_SLUGS.each do |key, slug_name|
      existing = collections.where(is_default: true).where("slug = ? OR slug = ?", slug_name, "#{slug_name}-#{id}").first
      next if existing.present?

      collections.create!(
        slug: "#{slug_name}-#{id}",
        is_default: true,
        name: "#{key.to_s.titleize} (#{id})",
        collection_type: :shelf
      )
    end
  end

  private

  def assign_defaults
    self.name = oauth_name if name.blank? && oauth_name.present?
    self.slug = "#{display_name.parameterize}-#{SecureRandom.hex(3)}" if slug.blank? && display_name.present?
    self.searchable_text = normalize_search_text("#{display_name} #{email}")
  end
end
