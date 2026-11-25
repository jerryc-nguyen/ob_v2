module Books
  module Queries
    class CatalogBooksQuery
      def self.call(filter: nil)
        case filter.to_s
        when "trending"
          Book.available.trending
        when "popular"
          Book.available.popular
        else
          Book.available.recent
        end
      end
    end
  end
end
