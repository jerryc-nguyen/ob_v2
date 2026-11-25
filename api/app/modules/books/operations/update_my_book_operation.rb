module Books
  module Operations
    class UpdateMyBookOperation
      def self.call(current_user:, id:, params:)
        book = Book.available.find_by(id: id)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách" } if book.blank?
        return { status: false, code: 403, data: nil, message: "Bạn không có quyền chỉnh sửa sách này" } if book.owner_id != current_user.id

        book.update!(params.slice(:name, :author, :description).compact)
        { status: true, code: 200, data: Books::Serializers::BookSerializer.represent(book).as_json, message: "Đã cập nhật sách" }
      end
    end
  end
end
