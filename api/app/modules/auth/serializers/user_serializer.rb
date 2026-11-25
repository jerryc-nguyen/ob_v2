module Auth
  module Serializers
    class UserSerializer < Grape::Entity
      expose :id
      expose :slug
      expose :email
      expose :display_name, as: :name
      expose :oauth_avatar, as: :avatar_url
      expose :about
      expose :city
      expose :role
      expose :available_books_count
      expose :created_at
    end
  end
end
