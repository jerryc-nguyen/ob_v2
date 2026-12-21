module Auth
  module Operations
    class ProfileOperation
      def self.call(current_user:)
        return { status: false, code: 401, data: nil, message: "Bạn cần đăng nhập để tiếp tục" } if current_user.blank?

        {
          status: true,
          code: 200,
          data: Auth::Serializers::UserSerializer.represent(current_user).as_json,
          message: "OK"
        }
      end
    end
  end
end
