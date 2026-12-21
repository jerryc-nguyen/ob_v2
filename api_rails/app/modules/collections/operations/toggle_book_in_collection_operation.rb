module Collections
  module Operations
    class ToggleBookInCollectionOperation
      def self.call(current_user:, slug:, book_id:)
        col = Collection.find_by(slug: slug)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy bộ sưu tập" } if col.blank?
        return { status: false, code: 403, data: nil, message: "Bạn không có quyền sửa bộ sưu tập này" } if col.owner_id != current_user.id

        book = Book.available.find_by(id: book_id)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách" } if book.blank?

        existing = if book.product_detail_id.present?
                     col.product_collections.where("product_id = ? OR product_detail_id = ?", book.id, book.product_detail_id).first
                   else
                     col.product_collections.find_by(product_id: book.id)
                   end
        added = false
        if existing.present?
          existing.destroy!
          added = false
        else
          col.product_collections.create!(product: book, product_detail_id: book.product_detail_id)
          added = true
        end
        col.update_books_count!

        { status: true, code: 200, data: { added: added, books_count: col.books_count }, message: "OK" }
      end
    end
  end
end
