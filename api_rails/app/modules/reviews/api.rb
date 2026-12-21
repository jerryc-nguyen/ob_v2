module Reviews
  class API < Grape::API
    resource :feeds do
      desc "List community feeds (reviews & posts)"
      params do
        optional :sort, type: String, values: %w[latest most_favorited], default: "latest"
        optional :user_slug, type: String
        optional :page, type: Integer, default: 1
        optional :per_page, type: Integer, default: 20
      end
      get do
        respond_with Reviews::Operations::FeedsOperation.call(params: declared(params, include_missing: false))
      end
    end

    resource :books do
      route_param :slug, type: String do
        desc "List reviews for a book"
        params do
          optional :sort, type: String, values: %w[latest most_favorited], default: "latest"
          optional :page, type: Integer, default: 1
          optional :per_page, type: Integer, default: 20
        end
        get :reviews do
          respond_with Reviews::Operations::BookReviewsOperation.call(slug: params[:slug], params: declared(params, include_missing: false))
        end
      end
    end

    resource :reviews do
      desc "Create a book review"
      params do
        optional :book_slug, type: String
        optional :product_key, type: String
        optional :book_id, type: Integer
        optional :title, type: String
        requires :content, type: String
        optional :vote_star, type: Integer, values: 0..5
      end
      post do
        authenticate!
        respond_with Reviews::Operations::UpsertReviewOperation.call(current_user: current_user, params: declared(params, include_missing: false))
      end

      desc "Update own book review"
      params do
        requires :id, type: Integer
        optional :title, type: String
        optional :content, type: String
        optional :vote_star, type: Integer, values: 0..5
      end
      patch ":id" do
        authenticate!
        respond_with Reviews::Operations::UpsertReviewOperation.call(current_user: current_user, id: params[:id], params: declared(params, include_missing: false))
      end

      desc "Delete own book review"
      params do
        requires :id, type: Integer
      end
      delete ":id" do
        authenticate!
        respond_with Reviews::Operations::DeleteReviewOperation.call(current_user: current_user, id: params[:id])
      end
    end

    resource :comments do
      desc "Create a comment or nested reply"
      params do
        requires :commentable_type, type: String
        requires :commentable_id, type: Integer
        requires :comment, type: String
        optional :parent_id, type: Integer
      end
      post do
        authenticate!
        respond_with Reviews::Operations::CreateCommentOperation.call(current_user: current_user, params: declared(params, include_missing: false))
      end

      desc "Delete own comment"
      params do
        requires :id, type: Integer
      end
      delete ":id" do
        authenticate!
        respond_with Reviews::Operations::DeleteCommentOperation.call(current_user: current_user, id: params[:id])
      end
    end

    resource :votes do
      desc "Toggle upvote on Post, Comment, or ProductCollection"
      params do
        requires :votable_type, type: String
        requires :votable_id, type: Integer
      end
      post :toggle do
        authenticate!
        respond_with Reviews::Operations::ToggleVoteOperation.call(current_user: current_user, params: declared(params, include_missing: false))
      end
    end
  end
end
