module Reviews
  module Services
    class RatingRecalculatorService
      def self.call(product_key:)
        return if product_key.blank?

        reviews = ProductReview.available.where(product_key: product_key).where("vote_star > 0")
        count = reviews.count
        avg = count.positive? ? (reviews.sum(:vote_star).to_f / count).round(2) : 0.0

        ProductDetail.where(product_key: product_key).update_all(obook_rating_count: count, obook_rating_average: avg)
        BookDetail.where(product_key: product_key).update_all(obook_rating_average: avg)
      end
    end
  end
end
