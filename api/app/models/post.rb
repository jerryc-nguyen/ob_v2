class Post < ApplicationRecord
  include SearchableTextNormalizer

  belongs_to :user
  has_many :comments, as: :commentable, dependent: :destroy
  has_many :votes, as: :votable, dependent: :destroy

  enum :status, { active: 0, inactive: 1 }

  scope :available, -> { where(deleted_at: nil).active }
  scope :order_by, ->(direction) {
    case direction.to_s
    when "most_favorited"
      order(cached_votes_up: :desc, created_at: :desc)
    else
      order(created_at: :desc)
    end
  }

  validates :content, presence: true
  validates :user, presence: true

  before_save do
    self.searchable_text = normalize_search_text(title)
    self.content_html = content if content_html.blank?
  end
end
