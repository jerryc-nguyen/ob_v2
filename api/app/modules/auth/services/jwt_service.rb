module Auth
  module Services
    class JwtService
      ALGORITHM = "HS256".freeze

      def self.secret_key
        ENV.fetch("JWT_SECRET") { Rails.application.secret_key_base }
      end

      def self.encode(user_id, exp: 30.days.from_now)
        payload = { user_id: user_id, exp: exp.to_i }
        JWT.encode(payload, secret_key, ALGORITHM)
      end

      def self.decode(token)
        return nil if token.blank?

        decoded = JWT.decode(token, secret_key, true, { algorithm: ALGORITHM })
        decoded.first&.with_indifferent_access
      rescue JWT::DecodeError, JWT::ExpiredSignature
        nil
      end
    end
  end
end
