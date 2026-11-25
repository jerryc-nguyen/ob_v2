module Books
  module Operations
    class ListBooksOperation
      def self.call(params:)
        page = (params[:page] || 1).to_i
        per_page = [(params[:per_page] || 20).to_i, 50].min

        relation = Books::Queries::CatalogBooksQuery.call(filter: params[:filter])
        paginated = relation.includes(:product_detail, :book_detail, :attachments).page(page).per(per_page)

        {
          status: true,
          code: 200,
          data: {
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
