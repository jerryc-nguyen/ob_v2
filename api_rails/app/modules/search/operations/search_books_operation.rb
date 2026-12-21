module Search
  module Operations
    class SearchBooksOperation
      def self.call(params:)
        query = SearchableTextNormalizer.normalize_search_text(params[:q])
        if query.blank?
          return {
            status: true,
            code: 200,
            data: { items: [], meta: { current_page: 1, total_pages: 0, total_count: 0 } },
            message: "OK"
          }
        end

        page = (params[:page] || 1).to_i
        per_page = [(params[:per_page] || 20).to_i, 50].min
        sanitized = "%#{Book.sanitize_sql_like(query)}%"

        relation = Book.available.uniq_item
                       .where("shoppe_products.searchable_text ILIKE ?", sanitized)
                       .includes(:product_detail, :book_detail, :attachments)
                       .order(rating_count: :desc, created_at: :desc)
        paginated = relation.page(page).per(per_page)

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
