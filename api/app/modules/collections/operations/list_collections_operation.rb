module Collections
  module Operations
    class ListCollectionsOperation
      def self.call(params:)
        page = (params[:page] || 1).to_i
        per_page = [(params[:per_page] || 20).to_i, 50].min

        scope = Collection.includes(:owner).order(created_at: :desc)
        if params[:user_slug].present?
          user = User.find_by(slug: params[:user_slug])
          scope = user ? scope.where(owner_id: user.id) : scope.none
        else
          scope = scope.user_created.has_books
        end

        paginated = scope.page(page).per(per_page)
        {
          status: true,
          code: 200,
          data: {
            items: Collections::Serializers::CollectionSerializer.represent(paginated).as_json,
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
