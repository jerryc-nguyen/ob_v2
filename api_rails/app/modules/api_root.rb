class APIRoot < Grape::API
  version "v1", using: :path
  format :json

  helpers do
    def bearer_token
      auth_header = headers["Authorization"].to_s
      return auth_header.split(" ").last if auth_header.start_with?("Bearer ")

      headers["X-Api-Token"].presence
    end

    def current_user
      return @current_user if defined?(@current_user)

      payload = Auth::Services::JwtService.decode(bearer_token)
      @current_user = payload ? User.find_by(id: payload[:user_id]) : nil
    end

    def authenticate!
      return if current_user.present?

      error!({ status: false, code: 401, data: nil, message: "Bạn cần đăng nhập để tiếp tục" }, 401)
    end

    def respond_with(result)
      status result[:code] if result.is_a?(Hash) && result[:code]
      result
    end
  end

  mount Auth::API
  mount Books::API
  mount Reviews::API
  mount Collections::API
  mount Search::API
end
