module Auth
  module Operations
    class OauthLoginOperation
      def self.call(params:)
        new(params: params).call
      end

      def initialize(params:)
        @provider = params[:provider].to_s
        @access_token = params[:access_token]
        @id_token = params[:id_token]
      end

      def call
        verified = Auth::Services::OauthVerifierService.call(
          provider: @provider,
          access_token: @access_token,
          id_token: @id_token
        )
        return { status: false, code: 401, data: nil, message: "Xác thực OAuth không hợp lệ" } if verified.blank?

        user = find_or_create_user(verified)
        user.ensure_default_shelves!
        user.update_columns(last_sign_in_at: Time.current, sign_in_count: user.sign_in_count + 1)

        token = Auth::Services::JwtService.encode(user.id)
        {
          status: true,
          code: 200,
          data: {
            token: token,
            user: Auth::Serializers::UserSerializer.represent(user).as_json
          },
          message: "Đăng nhập thành công"
        }
      end

      private

      def find_or_create_user(verified)
        provider = verified[:provider].to_s
        uid = verified[:uid].to_s
        email = verified[:email].to_s.strip.downcase
        name = verified[:name].presence || email.split("@").first

        user = User.find_by(provider: provider, uid: uid)
        user ||= Oauth.find_by(provider: provider, uid: uid)&.user
        user ||= User.find_by("LOWER(email) = ?", email) if email.present?
        return user if user.present?

        User.create!(
          provider: provider,
          uid: uid,
          email: email,
          name: name,
          oauth_name: name.presence || "Reader",
          oauth_avatar: verified[:avatar].to_s
        )
      end
    end
  end
end
