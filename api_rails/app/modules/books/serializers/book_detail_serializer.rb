module Books
  module Serializers
    class BookDetailSerializer < BookSerializer
      expose :reviews_count do |book|
        ProductReview.available.where(product_key: book.product_key).count
      end

      expose :collections do |book|
        cols = Collection.joins(:product_collections)
                         .where(is_default: false)
                         .where("product_collections.product_id = ? OR product_collections.product_detail_id = ?", book.id, book.product_detail_id)
                         .distinct
                         .limit(10)
        cols.map { |c| { id: c.id, name: c.name, slug: c.slug, books_count: c.books_count } }
      end
    end
  end
end
