module Reviews
  module Operations
    class CreateCommentOperation
      def self.call(current_user:, params:)
        commentable_type = params[:commentable_type] == "ProductReview" ? "Post" : params[:commentable_type].to_s
        return { status: false, code: 422, data: nil, message: "Loại đối tượng không hợp lệ" } unless %w[Post].include?(commentable_type)

        post = Post.available.find_by(id: params[:commentable_id])
        return { status: false, code: 404, data: nil, message: "Không tìm thấy bài viết" } if post.blank?

        comment = post.comments.new(
          user: current_user,
          comment: params[:comment],
          parent_id: params[:parent_id]
        )
        return { status: false, code: 422, data: nil, message: comment.errors.full_messages.to_sentence } unless comment.save

        post.update_column(:comments_count, post.comments.count)
        { status: true, code: 201, data: Reviews::Serializers::CommentSerializer.represent(comment).as_json, message: "Đã bình luận" }
      end
    end
  end
end
