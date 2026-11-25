module Books
  module Operations
    class UserBooksOperation
      def self.call(user_slug:, params:)
        user = User.find_by(slug: user_slug) || (user_slug.to_s.match?(/\A\d+\z/) ? User.find_by(id: user_slug) : nil)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy người dùng" } if user.blank?

        page = (params[:page] || 1).to_i
        per_page = [(params[:per_page] || 20).to_i, 50].min
        paginated = user.my_books.includes(:product_detail, :book_detail, :attachments).order(created_at: :desc).page(page).per(per_page)

        {
          status: true,
          code: 200,
          data: {
            user: Auth::Serializers::UserSerializer.represent(user).as_json,
            items: Books::Serializers::BookSerializer.represent(paginated).as_json,
            meta: {
              current_page: paginated.current_page,
              total_pages: paginated.total_pages,
              total_count: paginated.total_count
            }
          },
          message: "OK"
        }
      end
    end
  end
end
