module Reviews
  module Operations
    class BookReviewsOperation
      def self.call(slug:, params:)
        book = Book.available.find_by(slug: slug) ||
               Book.available.find_by(product_key: slug) ||
               (slug.to_s.match?(/\A\d+\z/) ? Book.available.find_by(id: slug) : nil)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách" } if book.blank?

        Reviews::Operations::FeedsOperation.call(params: params.merge(product_key: book.product_key))
      end
    end
  end
end
