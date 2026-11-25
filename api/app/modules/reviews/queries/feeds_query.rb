module Reviews
  module Queries
    class FeedsQuery
      def self.call(sort: "latest", user_slug: nil, product_key: nil)
        scope = ProductReview.available.includes(:user, :reviewed_book, comments: :user)

        if user_slug.present?
          user = User.find_by(slug: user_slug)
          scope = user ? scope.where(user_id: user.id) : scope.none
        end

        scope = scope.where(product_key: product_key) if product_key.present?
        scope.order_by(sort)
      end
    end
  end
end
