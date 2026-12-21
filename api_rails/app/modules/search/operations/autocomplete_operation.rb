module Search
  module Operations
    class AutocompleteOperation
      def self.call(params:)
        query = SearchableTextNormalizer.normalize_search_text(params[:q])
        if query.blank?
          return { status: true, code: 200, data: { books: [], collections: [] }, message: "OK" }
        end

        sanitized = "%#{Book.sanitize_sql_like(query)}%"
        books = Book.available.uniq_item.where("shoppe_products.searchable_text ILIKE ?", sanitized).limit(5)
        cols = Collection.user_created.where("collections.searchable_text ILIKE ?", sanitized).limit(3)

        {
          status: true,
          code: 200,
          data: {
            books: Books::Serializers::BookSerializer.represent(books).as_json,
            collections: Collections::Serializers::CollectionSerializer.represent(cols).as_json
          },
          message: "OK"
        }
      end
    end
  end
end
