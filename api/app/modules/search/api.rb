module Search
  class API < Grape::API
    resource :search do
      desc "Search catalog books"
      params do
        optional :q, type: String, default: ""
        optional :page, type: Integer, default: 1
        optional :per_page, type: Integer, default: 20
      end
      get :books do
        respond_with Search::Operations::SearchBooksOperation.call(params: declared(params, include_missing: false))
      end

      desc "Autocomplete books and collections"
      params do
        optional :q, type: String, default: ""
      end
      get :autocomplete do
        respond_with Search::Operations::AutocompleteOperation.call(params: declared(params, include_missing: false))
      end
    end
  end
end
