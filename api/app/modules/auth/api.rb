module Auth
  class API < Grape::API
    resource :auth do
      desc "OAuth login (Google/Facebook) preserving obook_v1 accounts"
      params do
        requires :provider, type: String
        requires :uid, type: String
        optional :email, type: String
        optional :name, type: String
        optional :oauth_name, type: String
        optional :avatar, type: String
        optional :oauth_avatar, type: String
      end
      post :oauth do
        result = Auth::Operations::OauthLoginOperation.call(params: declared(params, include_missing: false))
        status result[:code]
        result
      end

      desc "Development/Test quick login"
      params do
        requires :email, type: String
        optional :name, type: String
      end
      post :dev_login do
        result = Auth::Operations::DevLoginOperation.call(params: declared(params, include_missing: false))
        status result[:code]
        result
      end

      desc "Current user profile"
      get :profile do
        Auth::Operations::ProfileOperation.call(current_user: current_user)
      end
    end
  end
end
