module Auth
  module Operations
    class OauthLoginOperation
      def self.call(params:)
        new(params: params).call
      end

      def initialize(params:)
        @provider = params[:provider].to_s
        @uid = params[:uid].to_s
        @email = params[:email].to_s.strip.downcase
        @name = params[:name].presence || params[:oauth_name].presence || @email.split("@").first
        @avatar = params[:avatar].presence || params[:oauth_avatar].to_s
      end

      def call
        return { status: false, code: 422, data: nil, message: "Thiếu thông tin provider hoặc uid" } if @provider.blank? || @uid.blank?

        user = find_or_create_user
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

      def find_or_create_user
        user = User.find_by(provider: @provider, uid: @uid)
        user ||= User.find_by("LOWER(email) = ?", @email) if @email.present?
        return user if user.present?

        User.create!(
          provider: @provider,
          uid: @uid,
          email: @email,
          name: @name,
          oauth_name: @name.presence || "Reader",
          oauth_avatar: @avatar
        )
      end
    end
  end
end
