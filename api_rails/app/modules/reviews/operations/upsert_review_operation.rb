module Reviews
  module Operations
    class UpsertReviewOperation
      def self.call(current_user:, params:, id: nil)
        if id.present?
          update_review(current_user: current_user, id: id, params: params)
        else
          create_review(current_user: current_user, params: params)
        end
      end

      def self.create_review(current_user:, params:)
        book = Book.available.find_by(slug: params[:book_slug]) ||
               Book.available.find_by(product_key: params[:product_key]) ||
               Book.available.find_by(id: params[:book_id]) ||
               (params[:book_slug].to_s.match?(/\A\d+\z/) ? Book.available.find_by(id: params[:book_slug]) : nil)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách" } if book.blank?

        review = ProductReview.new(
          user: current_user,
          reviewed_book: book,
          product_key: book.product_key,
          title: params[:title],
          content: params[:content],
          vote_star: (params[:vote_star] || 0).to_i,
          confirmed_origin: true
        )

        unless review.save
          return { status: false, code: 422, data: nil, message: review.errors.full_messages.to_sentence }
        end

        Reviews::Services::RatingRecalculatorService.call(product_key: book.product_key)
        { status: true, code: 201, data: Reviews::Serializers::ReviewSerializer.represent(review).as_json, message: "Đã đăng review" }
      end

      def self.update_review(current_user:, id:, params:)
        review = ProductReview.available.find_by(id: id)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy review" } if review.blank?
        return { status: false, code: 403, data: nil, message: "Bạn không có quyền sửa review này" } if review.user_id != current_user.id

        updates = params.slice(:title, :content, :vote_star).compact
        updates[:content_html] = updates[:content] if updates[:content].present?
        unless review.update(updates)
          return { status: false, code: 422, data: nil, message: review.errors.full_messages.to_sentence }
        end

        Reviews::Services::RatingRecalculatorService.call(product_key: review.product_key)
        { status: true, code: 200, data: Reviews::Serializers::ReviewSerializer.represent(review).as_json, message: "Đã cập nhật review" }
      end
    end
  end
end
