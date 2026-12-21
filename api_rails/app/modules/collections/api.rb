module Collections
  class API < Grape::API
    resource :collections do
      desc "List collections or user shelves"
      params do
        optional :user_slug, type: String
        optional :page, type: Integer, default: 1
        optional :per_page, type: Integer, default: 20
      end
      get do
        respond_with Collections::Operations::ListCollectionsOperation.call(params: declared(params, include_missing: false))
      end

      desc "Create a custom collection"
      params do
        requires :name, type: String
        optional :description, type: String
        optional :collection_type, type: String, values: %w[collection shelf vote]
      end
      post do
        authenticate!
        respond_with Collections::Operations::CreateCollectionOperation.call(current_user: current_user, params: declared(params, include_missing: false))
      end

      route_param :slug, type: String do
        desc "Get collection detail with books"
        params do
          optional :user_slug, type: String
          optional :page, type: Integer, default: 1
          optional :per_page, type: Integer, default: 20
        end
        get do
          respond_with Collections::Operations::CollectionDetailOperation.call(slug: params[:slug], params: declared(params, include_missing: false))
        end

        desc "Toggle a book in/out of a collection"
        params do
          requires :book_id, type: Integer
        end
        post :toggle_book do
          authenticate!
          respond_with Collections::Operations::ToggleBookInCollectionOperation.call(
            current_user: current_user,
            slug: params[:slug],
            book_id: params[:book_id]
          )
        end
      end
    end
  end
end
