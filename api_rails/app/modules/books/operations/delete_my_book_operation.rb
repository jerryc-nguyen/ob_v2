module Books
  module Operations
    class DeleteMyBookOperation
      def self.call(current_user:, id:)
        book = Book.available.find_by(id: id)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách" } if book.blank?
        return { status: false, code: 403, data: nil, message: "Bạn không có quyền xóa sách này" } if book.owner_id != current_user.id

        book.update!(deleted_at: Time.current)
        if book.product_detail.present? && book.product_detail.owners_count > 0
          book.product_detail.decrement!(:owners_count)
        end

        { status: true, code: 200, data: nil, message: "Đã xóa sách khỏi thư viện" }
      end
    end
  end
end
