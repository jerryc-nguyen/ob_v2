module Books
  module Operations
    class BookDetailOperation
      def self.call(slug:)
        book = Book.available.find_by(slug: slug) ||
               Book.available.find_by(product_key: slug) ||
               (slug.to_s.match?(/\A\d+\z/) ? Book.available.find_by(id: slug) : nil)

        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách" } if book.blank?

        {
          status: true,
          code: 200,
          data: Books::Serializers::BookDetailSerializer.represent(book).as_json,
          message: "OK"
        }
      end
    end
  end
end
