module Auth
  class API < Grape::API
    resource :auth do
      desc "OAuth login (Google/Facebook) preserving obook_v1 accounts"
      params do
        requires :provider, type: String, values: %w[google_oauth2 facebook]
        optional :access_token, type: String
        optional :id_token, type: String
      end
      post :oauth do
        respond_with Auth::Operations::OauthLoginOperation.call(params: declared(params, include_missing: false))
      end

      desc "Development/Test quick login"
      params do
        requires :email, type: String
        optional :name, type: String
      end
      post :dev_login do
        respond_with Auth::Operations::DevLoginOperation.call(params: declared(params, include_missing: false))
      end

      desc "Current user profile"
      get :profile do
        respond_with Auth::Operations::ProfileOperation.call(current_user: current_user)
      end
    end
  end
end
