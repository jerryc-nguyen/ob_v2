module Reviews
  module Serializers
    class CommentSerializer < Grape::Entity
      expose :id
      expose :comment
      expose :commentable_type
      expose :commentable_id
      expose :parent_id
      expose :cached_votes_up
      expose :created_at

      expose :user do |c|
        { id: c.user_id, name: c.user&.display_name, slug: c.user&.slug, avatar_url: c.user&.oauth_avatar }
      end
    end
  end
end
