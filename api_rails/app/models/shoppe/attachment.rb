module Shoppe
  class Attachment < ApplicationRecord
    self.table_name = "shoppe_attachments"
    belongs_to :attachable, polymorphic: true, optional: true

    def file_url
      cached_urls&.dig("original_url") ||
        cached_urls&.dig("thumb_url") ||
        cached_urls&.dig("original") ||
        cached_urls&.dig("thumb") ||
        file
    end
  end
end
