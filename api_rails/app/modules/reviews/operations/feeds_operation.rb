module Reviews
  module Operations
    class FeedsOperation
      def self.call(params:)
        page = (params[:page] || 1).to_i
        per_page = [(params[:per_page] || 20).to_i, 50].min
        relation = Reviews::Queries::FeedsQuery.call(
          sort: params[:sort],
          user_slug: params[:user_slug],
          product_key: params[:product_key]
        )
        paginated = relation.page(page).per(per_page)

        {
          status: true,
          code: 200,
          data: {
            items: Reviews::Serializers::ReviewSerializer.represent(paginated).as_json,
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
