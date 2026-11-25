module Books
  module Serializers
    class BookSerializer < Grape::Entity
      expose :id
      expose :slug
      expose :product_key
      expose :name
      expose :author
      expose :isbn13
      expose :description do |book|
        Shared::Helpers::HtmlTextCleaner.clean(book.description.presence || book.book_detail&.description)
      end
      expose :cover_image_url
      expose :rating_average
      expose :rating_count
      expose :owner_id
      expose :product_detail_id
      expose :created_at

      expose :owners_count do |book|
        book.product_detail&.owners_count || book.book_detail&.owners_count || 1
      end

      expose :obook_rating_average do |book|
        book.product_detail&.obook_rating_average || book.book_detail&.obook_rating_average || book.rating_average
      end

      expose :obook_rating_count do |book|
        book.product_detail&.obook_rating_count || book.rating_count
      end
    end
  end
end
