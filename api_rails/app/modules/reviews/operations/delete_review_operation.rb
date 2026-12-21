module Reviews
  module Operations
    class DeleteReviewOperation
      def self.call(current_user:, id:)
        review = ProductReview.available.find_by(id: id)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy review" } if review.blank?
        return { status: false, code: 403, data: nil, message: "Bạn không có quyền xóa review này" } if review.user_id != current_user.id

        review.update!(deleted_at: Time.current)
        Reviews::Services::RatingRecalculatorService.call(product_key: review.product_key)
        { status: true, code: 200, data: nil, message: "Đã xóa review" }
      end
    end
  end
end
