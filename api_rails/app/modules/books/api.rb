module Books
  class API < Grape::API
    resource :books do
      desc "List catalog books"
      params do
        optional :filter, type: String, values: %w[trending popular recent]
        optional :page, type: Integer, default: 1
        optional :per_page, type: Integer, default: 20
      end
      get do
        respond_with Books::Operations::ListBooksOperation.call(params: declared(params, include_missing: false))
      end

      desc "Get book detail by slug or product_key"
      params do
        requires :slug, type: String
      end
      get ":slug" do
        respond_with Books::Operations::BookDetailOperation.call(slug: params[:slug])
      end
    end

    resource :users do
      route_param :slug, type: String do
        desc "List user's personal library books"
        params do
          optional :page, type: Integer, default: 1
          optional :per_page, type: Integer, default: 20
        end
        get :books do
          respond_with Books::Operations::UserBooksOperation.call(user_slug: params[:slug], params: declared(params, include_missing: false))
        end
      end
    end

    resource :my_books do
      desc "Add a book to current user's personal library"
      params do
        optional :product_key, type: String
        optional :name, type: String
        optional :author, type: String
        optional :description, type: String
        optional :isbn13, type: Integer
      end
      post do
        authenticate!
        respond_with Books::Operations::AddMyBookOperation.call(current_user: current_user, params: declared(params, include_missing: false))
      end

      desc "Update a book in personal library"
      params do
        requires :id, type: Integer
        optional :name, type: String
        optional :author, type: String
        optional :description, type: String
      end
      patch ":id" do
        authenticate!
        respond_with Books::Operations::UpdateMyBookOperation.call(current_user: current_user, id: params[:id], params: declared(params, include_missing: false))
      end

      desc "Remove a book from personal library"
      params do
        requires :id, type: Integer
      end
      delete ":id" do
        authenticate!
        respond_with Books::Operations::DeleteMyBookOperation.call(current_user: current_user, id: params[:id])
      end
    end
  end
end
