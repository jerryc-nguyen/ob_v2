module SearchableTextNormalizer
  extend ActiveSupport::Concern

  class_methods do
    def normalize_search_text(value)
      return "" if value.blank?

      I18n.transliterate(value.to_s).downcase.strip.gsub(/\s+/, " ")
    end
  end

  def normalize_search_text(value)
    self.class.normalize_search_text(value)
  end
end
