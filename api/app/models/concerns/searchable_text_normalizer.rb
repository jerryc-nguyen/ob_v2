module SearchableTextNormalizer
  extend ActiveSupport::Concern

  VIETNAMESE_MAP = {
    /[àáạảãâầấậẩẫăằắặẳẵ]/ => "a",
    /[ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴ]/ => "A",
    /[èéẹẻẽêềếệểễ]/ => "e",
    /[ÈÉẸẺẼÊỀẾỆỂỄ]/ => "E",
    /[ìíịỉĩ]/ => "i",
    /[ÌÍỊỈĨ]/ => "I",
    /[òóọỏõôồốộổỗơờớợởỡ]/ => "o",
    /[ÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠ]/ => "O",
    /[ùúụủũưừứựửữ]/ => "u",
    /[ÙÚỤỦŨƯỪỨỰỬỮ]/ => "U",
    /[ỳýỵỷỹ]/ => "y",
    /[ỲÝỴỶỸ]/ => "Y",
    /đ/ => "d",
    /Đ/ => "D"
  }.freeze

  def self.normalize_search_text(value)
    return "" if value.blank?

    str = value.to_s.dup
    VIETNAMESE_MAP.each { |pattern, replacement| str.gsub!(pattern, replacement) }
    I18n.transliterate(str).downcase.strip.gsub(/\s+/, " ")
  end

  class_methods do
    def normalize_search_text(value)
      SearchableTextNormalizer.normalize_search_text(value)
    end
  end

  def normalize_search_text(value)
    SearchableTextNormalizer.normalize_search_text(value)
  end
end
