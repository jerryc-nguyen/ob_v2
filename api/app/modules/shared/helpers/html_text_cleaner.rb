module Shared
  module Helpers
    class HtmlTextCleaner
      # Converts block/line-break HTML tags to newlines, strips remaining HTML, and decodes entities.
      def self.clean(raw)
        return nil if raw.blank?

        with_breaks = raw.to_s.gsub(%r{<br\s*/?>|</(?:p|div|li|h[1-6])>}i, "\n")
        plain = Nokogiri::HTML.fragment(with_breaks).text
        plain.tr("\u00A0", " ").gsub(/\r\n?/, "\n").gsub(/\n{3,}/, "\n\n").strip
      end
    end
  end
end
