module Auth
  module Operations
    class DevLoginOperation
      def self.call(params:)
        new(params: params).call
      end

      def initialize(params:)
        @email = params[:email].to_s.strip.downcase
        @name = params[:name].presence || @email.split("@").first
      end

      def call
        unless Rails.env.development? || Rails.env.test?
          return { status: false, code: 403, data: nil, message: "Dev login chỉ hoạt động ở môi trường development/test" }
        end

        return { status: false, code: 422, data: nil, message: "Email không được để trống" } if @email.blank?

        user = User.find_by("LOWER(email) = ?", @email) || User.create!(
          provider: "dev",
          uid: SecureRandom.uuid,
          email: @email,
          name: @name,
          oauth_name: @name.presence || "Dev Reader"
        )
        user.ensure_default_shelves!

        token = Auth::Services::JwtService.encode(user.id)
        {
          status: true,
          code: 200,
          data: {
            token: token,
            user: Auth::Serializers::UserSerializer.represent(user).as_json
          },
          message: "Dev login thành công"
        }
      end
    end
  end
end
