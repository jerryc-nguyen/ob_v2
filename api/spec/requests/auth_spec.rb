require "rails_helper"

RSpec.describe "Auth API", type: :request do
  describe "POST /api/v1/auth/oauth" do
    before do
      allow(Auth::Services::OauthVerifierService).to receive(:call).and_return({
        provider: "facebook",
        uid: "fb_123",
        email: "old@obook.vn",
        name: "Old User"
      })
    end

    it "logs in existing obook_v1 user by provider and uid without duplicating" do
      user = User.create!(provider: "facebook", uid: "fb_123", email: "old@obook.vn", oauth_name: "Old User")

      expect {
        post "/api/v1/auth/oauth", params: { provider: "facebook", access_token: "valid-tok" }
      }.not_to change(User, :count)

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["status"]).to eq(true)
      expect(body.dig("data", "user", "id")).to eq(user.id)
      expect(body.dig("data", "token")).to be_present
    end

    it "falls back to matching existing user by email when provider/uid differs" do
      allow(Auth::Services::OauthVerifierService).to receive(:call).and_return({
        provider: "google_oauth2",
        uid: "gg_111",
        email: "same@obook.vn",
        name: "Same User"
      })
      user = User.create!(provider: "facebook", uid: "fb_999", email: "same@obook.vn", oauth_name: "Same User")

      expect {
        post "/api/v1/auth/oauth", params: { provider: "google_oauth2", access_token: "valid-tok" }
      }.not_to change(User, :count)

      body = JSON.parse(response.body)
      expect(body.dig("data", "user", "id")).to eq(user.id)
    end

    it "creates a new user with 4 default shelves and does not duplicate v1 default shelves" do
      allow(Auth::Services::OauthVerifierService).to receive(:call).and_return({
        provider: "google_oauth2",
        uid: "gg_new",
        email: "new@obook.vn",
        name: "New Reader"
      })
      expect {
        post "/api/v1/auth/oauth", params: { provider: "google_oauth2", access_token: "valid-tok" }
      }.to change(User, :count).by(1)

      new_user = User.find_by!(email: "new@obook.vn")
      expect(new_user.collections.where(is_default: true).count).to eq(4)

      # Existing v1 user with legacy slug "favorited" etc. should not get duplicates
      v1_user = User.create!(provider: "facebook", uid: "v1_u", email: "v1@obook.vn", oauth_name: "V1")
      Collection::DEFAULT_SLUGS.each_value { |s| v1_user.collections.create!(name: s.titleize, slug: s, is_default: true, collection_type: :shelf) }
      v1_user.ensure_default_shelves!
      expect(v1_user.collections.where(is_default: true).count).to eq(4)
    end
  end

  describe "GET /api/v1/auth/profile" do
    it "returns HTTP 401 without token and 200 with valid Bearer JWT" do
      get "/api/v1/auth/profile"
      expect(response).to have_http_status(:unauthorized)
      expect(JSON.parse(response.body)["code"]).to eq(401)

      user = User.create!(provider: "google_oauth2", uid: "gg_prof", email: "prof@obook.vn", oauth_name: "Prof")
      token = Auth::Services::JwtService.encode(user.id)
      get "/api/v1/auth/profile", headers: { "Authorization" => "Bearer #{token}" }

      body = JSON.parse(response.body)
      expect(body["status"]).to eq(true)
      expect(body.dig("data", "id")).to eq(user.id)
    end
  end
end
