require "net/http"
require "json"

module Auth
  module Services
    class OauthVerifierService
      def self.call(provider:, access_token: nil, id_token: nil)
        case provider.to_s
        when "google_oauth2"
          verify_google(id_token: id_token, access_token: access_token)
        when "facebook"
          verify_facebook(access_token: access_token)
        end
      end

      def self.verify_google(id_token: nil, access_token: nil)
        uri = if id_token.present?
                URI("https://oauth2.googleapis.com/tokeninfo?id_token=#{URI.encode_www_form_component(id_token)}")
              elsif access_token.present?
                URI("https://www.googleapis.com/oauth2/v3/userinfo")
              else
                return nil
              end

        req = Net::HTTP::Get.new(uri)
        req["Authorization"] = "Bearer #{access_token}" if id_token.blank? && access_token.present?
        res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true) { |http| http.request(req) }
        return nil unless res.is_a?(Net::HTTPSuccess)

        data = JSON.parse(res.body)
        uid = data["sub"].presence
        return nil if uid.blank?

        { provider: "google_oauth2", uid: uid, email: data["email"], name: data["name"], avatar: data["picture"] }
      rescue StandardError
        nil
      end

      def self.verify_facebook(access_token: nil)
        return nil if access_token.blank?

        uri = URI("https://graph.facebook.com/me?fields=id,name,email,picture&access_token=#{URI.encode_www_form_component(access_token)}")
        res = Net::HTTP.get_response(uri)
        return nil unless res.is_a?(Net::HTTPSuccess)

        data = JSON.parse(res.body)
        uid = data["id"].presence
        return nil if uid.blank?

        {
          provider: "facebook",
          uid: uid,
          email: data["email"],
          name: data["name"],
          avatar: data.dig("picture", "data", "url")
        }
      rescue StandardError
        nil
      end
    end
  end
end
