require "rails_helper"

RSpec.describe "Auth API", type: :request do
  describe "POST /api/v1/auth/oauth" do
    it "logs in existing obook_v1 user by provider and uid without duplicating" do
      user = User.create!(provider: "facebook", uid: "fb_123", email: "old@obook.vn", oauth_name: "Old User")

      expect {
        post "/api/v1/auth/oauth", params: { provider: "facebook", uid: "fb_123", email: "old@obook.vn", name: "Old User" }
      }.not_to change(User, :count)

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["status"]).to eq(true)
      expect(body.dig("data", "user", "id")).to eq(user.id)
      expect(body.dig("data", "token")).to be_present
    end

    it "falls back to matching existing user by email when provider/uid differs" do
      user = User.create!(provider: "facebook", uid: "fb_999", email: "same@obook.vn", oauth_name: "Same User")

      expect {
        post "/api/v1/auth/oauth", params: { provider: "google_oauth2", uid: "gg_111", email: "same@obook.vn", name: "Same User" }
      }.not_to change(User, :count)

      body = JSON.parse(response.body)
      expect(body.dig("data", "user", "id")).to eq(user.id)
    end

    it "creates a new user with 4 default shelves when no match exists" do
      expect {
        post "/api/v1/auth/oauth", params: { provider: "google_oauth2", uid: "gg_new", email: "new@obook.vn", name: "New Reader" }
      }.to change(User, :count).by(1)

      new_user = User.find_by!(email: "new@obook.vn")
      expect(new_user.collections.where(is_default: true).count).to eq(4)
    end
  end

  describe "GET /api/v1/auth/profile" do
    it "returns 401 without token and 200 with valid Bearer JWT" do
      get "/api/v1/auth/profile"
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
