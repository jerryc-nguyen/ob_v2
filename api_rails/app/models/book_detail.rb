class BookDetail < ApplicationRecord
  include SearchableTextNormalizer

  before_save do
    self.searchable_text = normalize_search_text("#{name} #{author}")
  end
end
