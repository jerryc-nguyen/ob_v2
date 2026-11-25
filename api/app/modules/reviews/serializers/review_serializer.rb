module Reviews
  module Serializers
    class ReviewSerializer < Grape::Entity
      expose :id
      expose :title
      expose :content
      expose :vote_star
      expose :product_key
      expose :product_id
      expose :comments_count
      expose :cached_votes_up
      expose :confirmed_origin
      expose :created_at
      expose :updated_at

      expose :safe_content_html do |review|
        Sanitize.fragment(review.content_html.presence || review.content.to_s, Sanitize::Config::BASIC)
      end

      expose :user do |review|
        { id: review.user_id, name: review.user&.display_name, slug: review.user&.slug, avatar_url: review.user&.oauth_avatar }
      end

      expose :book do |review|
        b = review.reviewed_book || Book.available.find_by(product_key: review.product_key)
        b ? { id: b.id, name: b.name, author: b.author, slug: b.slug, product_key: b.product_key, cover_image_url: b.cover_image_url } : nil
      end

      expose :comments do |review|
        comments_list = review.comments.includes(:user).order(created_at: :asc)
        Reviews::Serializers::CommentSerializer.represent(comments_list).as_json
      end
    end
  end
end
